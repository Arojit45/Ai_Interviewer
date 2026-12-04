package com.getsetskilled.mockinterview.common.observability;

import io.micrometer.core.instrument.Counter;
import io.micrometer.core.instrument.MeterRegistry;
import io.micrometer.core.instrument.Timer;
import java.time.Duration;
import org.springframework.stereotype.Component;

@Component
public class InterviewMetrics {

    private final MeterRegistry meterRegistry;
    private final Counter sessionsCreatedCounter;
    private final Counter sessionsCompletedCounter;
    private final Counter evaluationJobsQueuedCounter;
    private final Counter evaluationJobsCompletedCounter;
    private final Counter evaluationJobsRetriedCounter;
    private final Counter evaluationJobsFailedCounter;
    private final Counter geminiSuccessCounter;
    private final Counter geminiFailureCounter;
    private final Timer geminiLatencyTimer;

    public InterviewMetrics(MeterRegistry meterRegistry) {
        this.meterRegistry = meterRegistry;
        this.sessionsCreatedCounter = Counter.builder("mockinterview.sessions.created")
                .description("Number of interview sessions created")
                .register(meterRegistry);
        this.sessionsCompletedCounter = Counter.builder("mockinterview.sessions.completed")
                .description("Number of interview sessions completed")
                .register(meterRegistry);
        this.evaluationJobsQueuedCounter = Counter.builder("mockinterview.evaluation.jobs.queued")
                .description("Number of evaluation jobs queued")
                .register(meterRegistry);
        this.evaluationJobsCompletedCounter = Counter.builder("mockinterview.evaluation.jobs.completed")
                .description("Number of evaluation jobs completed")
                .register(meterRegistry);
        this.evaluationJobsRetriedCounter = Counter.builder("mockinterview.evaluation.jobs.retried")
                .description("Number of evaluation job retries scheduled")
                .register(meterRegistry);
        this.evaluationJobsFailedCounter = Counter.builder("mockinterview.evaluation.jobs.failed")
                .description("Number of evaluation jobs permanently failed")
                .register(meterRegistry);
        this.geminiSuccessCounter = Counter.builder("mockinterview.ai.requests")
                .tag("outcome", "success")
                .description("Number of successful AI evaluation requests")
                .register(meterRegistry);
        this.geminiFailureCounter = Counter.builder("mockinterview.ai.requests")
                .tag("outcome", "failure")
                .description("Number of failed AI evaluation requests")
                .register(meterRegistry);
        this.geminiLatencyTimer = Timer.builder("mockinterview.ai.latency")
                .description("Latency of AI answer evaluation calls")
                .publishPercentiles(0.5, 0.95, 0.99)
                .register(meterRegistry);
    }

    public void incrementSessionCreated() {
        sessionsCreatedCounter.increment();
    }

    public void incrementSessionCompleted() {
        sessionsCompletedCounter.increment();
    }

    public void incrementJobQueued() {
        evaluationJobsQueuedCounter.increment();
    }

    public void incrementJobCompleted() {
        evaluationJobsCompletedCounter.increment();
    }

    public void incrementJobRetried() {
        evaluationJobsRetriedCounter.increment();
    }

    public void incrementJobFailed() {
        evaluationJobsFailedCounter.increment();
    }

    public void recordAiEvaluation(Duration duration, boolean success) {
        geminiLatencyTimer.record(duration);
        if (success) {
            geminiSuccessCounter.increment();
        } else {
            geminiFailureCounter.increment();
        }
    }

    public void recordApiError(String errorCode, int status) {
        Counter.builder("mockinterview.api.errors")
                .tag("code", errorCode == null ? "UNKNOWN" : errorCode)
                .tag("status", String.valueOf(status))
                .description("API error responses returned")
                .register(meterRegistry)
                .increment();
    }
}
