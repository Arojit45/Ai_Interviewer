package com.getsetskilled.mockinterview.evaluation.dto;

import com.getsetskilled.mockinterview.session.entity.SessionStatus;
import java.util.UUID;

public record TriggerEvaluationResponse(
        UUID sessionId,
        SessionStatus sessionStatus,
        int newlyQueuedJobs,
        int retriedFailedJobs
) {}
