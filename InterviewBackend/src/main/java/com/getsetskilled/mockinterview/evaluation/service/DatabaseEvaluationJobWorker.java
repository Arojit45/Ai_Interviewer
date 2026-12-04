package com.getsetskilled.mockinterview.evaluation.service;

import com.getsetskilled.mockinterview.config.AppProperties;
import com.getsetskilled.mockinterview.evaluation.entity.EvaluationJob;
import com.getsetskilled.mockinterview.evaluation.entity.EvaluationJobStatus;
import com.getsetskilled.mockinterview.evaluation.repository.EvaluationJobRepository;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.Executor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.data.domain.PageRequest;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

@Component
public class DatabaseEvaluationJobWorker {

    private static final Logger log = LoggerFactory.getLogger(DatabaseEvaluationJobWorker.class);

    private final EvaluationJobRepository jobRepository;
    private final AnswerEvaluationProcessor processor;
    private final AppProperties appProperties;
    private final Executor evaluationExecutor;
    private final TransactionTemplate transactionTemplate;
    private final String workerId = "worker-" + UUID.randomUUID().toString().substring(0, 8);

    public DatabaseEvaluationJobWorker(
            EvaluationJobRepository jobRepository,
            AnswerEvaluationProcessor processor,
            AppProperties appProperties,
            @Qualifier("evaluationExecutor") Executor evaluationExecutor,
            PlatformTransactionManager transactionManager
    ) {
        this.jobRepository = jobRepository;
        this.processor = processor;
        this.appProperties = appProperties;
        this.evaluationExecutor = evaluationExecutor;
        this.transactionTemplate = new TransactionTemplate(transactionManager);
    }

    @EventListener(ApplicationReadyEvent.class)
    public void recoverOnStartup() {
        if (!appProperties.evaluation().worker().enabled()) {
            return;
        }
        Instant now = Instant.now();
        Integer recovered = transactionTemplate.execute(status -> jobRepository.recoverStaleProcessingJobs(
                EvaluationJobStatus.PROCESSING,
                EvaluationJobStatus.PENDING,
                now,
                now
        ));
        if (recovered != null && recovered > 0) {
            log.info("Recovered {} interrupted PROCESSING evaluation job(s) on startup.", recovered);
        }
    }

    @Scheduled(fixedDelayString = "${app.evaluation.worker.poll-interval-ms:1500}")
    public void pollAndProcessJobs() {
        if (!appProperties.evaluation().worker().enabled()) {
            return;
        }

        recoverStaleLocks();

        int batchSize = Math.max(1, appProperties.evaluation().worker().batchSize());
        List<EvaluationJob> dueJobs = jobRepository.findDueJobs(
                EvaluationJobStatus.PENDING,
                Instant.now(),
                PageRequest.of(0, batchSize * 4)
        );
        if (dueJobs.isEmpty()) {
            return;
        }

        // Process at most one job per session per poll tick so each interview's
        // AI chat memory (previous_interaction_id) advances sequentially.
        Map<UUID, EvaluationJob> onePerSession = new LinkedHashMap<>();
        for (EvaluationJob job : dueJobs) {
            onePerSession.putIfAbsent(job.getSessionId(), job);
            if (onePerSession.size() >= batchSize) {
                break;
            }
        }

        List<CompletableFuture<Void>> futures = onePerSession.values().stream()
                .map(job -> CompletableFuture.runAsync(
                        () -> processor.processJob(job.getId(), workerId),
                        evaluationExecutor
                ))
                .toList();

        CompletableFuture.allOf(futures.toArray(CompletableFuture[]::new)).join();
    }

    public void recoverStaleLocks() {
        long staleSeconds = Math.max(10, appProperties.evaluation().worker().staleLockSeconds());
        Instant now = Instant.now();
        Instant threshold = now.minusSeconds(staleSeconds);
        Integer recovered = transactionTemplate.execute(status -> jobRepository.recoverStaleProcessingJobs(
                EvaluationJobStatus.PROCESSING,
                EvaluationJobStatus.PENDING,
                threshold,
                now
        ));
        if (recovered != null && recovered > 0) {
            log.warn("Recovered {} stale evaluation job lock(s) older than {}s.", recovered, staleSeconds);
        }
    }
}
