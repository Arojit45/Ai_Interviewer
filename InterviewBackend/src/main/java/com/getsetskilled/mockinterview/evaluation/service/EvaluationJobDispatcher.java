package com.getsetskilled.mockinterview.evaluation.service;

import com.getsetskilled.mockinterview.evaluation.entity.EvaluationJob;
import java.util.UUID;

/**
 * Abstraction over the asynchronous evaluation job queue boundary.
 * Currently backed by PostgreSQL (DatabaseEvaluationJobDispatcher + DatabaseEvaluationJobWorker);
 * can be swapped to RabbitMQ or another broker without changing evaluation business logic.
 */
public interface EvaluationJobDispatcher {

    EvaluationJob enqueueForAnswer(UUID sessionId, UUID answerId);
}
