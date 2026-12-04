package com.getsetskilled.mockinterview.evaluation.service;

import com.getsetskilled.mockinterview.common.observability.InterviewMetrics;
import com.getsetskilled.mockinterview.config.AppProperties;
import com.getsetskilled.mockinterview.evaluation.entity.EvaluationJob;
import com.getsetskilled.mockinterview.evaluation.repository.EvaluationJobRepository;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class DatabaseEvaluationJobDispatcher implements EvaluationJobDispatcher {

    private final EvaluationJobRepository jobRepository;
    private final AppProperties appProperties;
    private final InterviewMetrics metrics;

    public DatabaseEvaluationJobDispatcher(
            EvaluationJobRepository jobRepository,
            AppProperties appProperties,
            InterviewMetrics metrics
    ) {
        this.jobRepository = jobRepository;
        this.appProperties = appProperties;
        this.metrics = metrics;
    }

    @Override
    @Transactional
    public EvaluationJob enqueueForAnswer(UUID sessionId, UUID answerId) {
        Optional<EvaluationJob> existing = jobRepository.findByAnswerId(answerId);
        if (existing.isPresent()) {
            return existing.get();
        }

        int maxAttempts = Math.max(1, appProperties.evaluation().worker().maxAttempts());
        EvaluationJob job = new EvaluationJob(
                UUID.randomUUID(),
                sessionId,
                answerId,
                maxAttempts,
                Instant.now()
        );
        EvaluationJob saved = jobRepository.save(job);
        metrics.incrementJobQueued();
        return saved;
    }
}
