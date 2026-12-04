package com.getsetskilled.mockinterview.evaluation.dto;

import com.getsetskilled.mockinterview.session.entity.SessionStatus;
import java.util.List;
import java.util.UUID;

public record EvaluationStatusResponse(
        UUID sessionId,
        SessionStatus sessionStatus,
        int totalQuestions,
        int submittedAnswers,
        int skippedAnswers,
        long pendingJobs,
        long processingJobs,
        long completedJobs,
        long failedJobs,
        boolean reportReady,
        List<JobDetail> jobs
) {
    public record JobDetail(
            UUID jobId,
            UUID answerId,
            String status,
            int attempts,
            int maxAttempts,
            String lastError
    ) {}
}
