package com.getsetskilled.mockinterview.report.dto;

public record TopicBreakdownDto(
        String topic,
        int questionCount,
        int answeredCount,
        int skippedCount,
        Integer averageScore
) {}
