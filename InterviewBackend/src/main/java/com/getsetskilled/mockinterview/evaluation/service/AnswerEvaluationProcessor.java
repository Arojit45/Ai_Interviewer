package com.getsetskilled.mockinterview.evaluation.service;

import com.getsetskilled.mockinterview.answer.entity.AnswerStatus;
import com.getsetskilled.mockinterview.answer.entity.InterviewAnswer;
import com.getsetskilled.mockinterview.answer.repository.InterviewAnswerRepository;
import com.getsetskilled.mockinterview.common.exception.ExternalServiceException;
import com.getsetskilled.mockinterview.common.observability.InterviewMetrics;
import com.getsetskilled.mockinterview.common.util.LogSanitizer;
import com.getsetskilled.mockinterview.config.AppProperties;
import com.getsetskilled.mockinterview.evaluation.dto.GeminiEvaluationPayload;
import com.getsetskilled.mockinterview.evaluation.entity.AnswerEvaluation;
import com.getsetskilled.mockinterview.evaluation.entity.EvaluationJob;
import com.getsetskilled.mockinterview.evaluation.entity.EvaluationJobStatus;
import com.getsetskilled.mockinterview.evaluation.entity.EvaluationStatus;
import com.getsetskilled.mockinterview.evaluation.repository.AnswerEvaluationRepository;
import com.getsetskilled.mockinterview.evaluation.repository.EvaluationJobRepository;
import com.getsetskilled.mockinterview.integration.gemini.AnswerEvaluationRequest;
import com.getsetskilled.mockinterview.integration.gemini.AnswerEvaluationResult;
import com.getsetskilled.mockinterview.integration.gemini.AnswerEvaluator;
import com.getsetskilled.mockinterview.question.entity.InterviewQuestion;
import com.getsetskilled.mockinterview.question.repository.InterviewQuestionRepository;
import com.getsetskilled.mockinterview.report.service.InterviewReportService;
import com.getsetskilled.mockinterview.session.entity.InterviewSession;
import com.getsetskilled.mockinterview.session.entity.SessionStatus;
import com.getsetskilled.mockinterview.session.repository.InterviewSessionRepository;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

@Service
public class AnswerEvaluationProcessor {

    private static final Logger log = LoggerFactory.getLogger(AnswerEvaluationProcessor.class);

    private final EvaluationJobRepository jobRepository;
    private final InterviewAnswerRepository answerRepository;
    private final InterviewQuestionRepository questionRepository;
    private final InterviewSessionRepository sessionRepository;
    private final AnswerEvaluationRepository evaluationRepository;
    private final AnswerEvaluator answerEvaluator;
    private final InterviewReportService reportService;
    private final InterviewMetrics metrics;
    private final AppProperties appProperties;
    private final TransactionTemplate transactionTemplate;

    public AnswerEvaluationProcessor(
            EvaluationJobRepository jobRepository,
            InterviewAnswerRepository answerRepository,
            InterviewQuestionRepository questionRepository,
            InterviewSessionRepository sessionRepository,
            AnswerEvaluationRepository evaluationRepository,
            AnswerEvaluator answerEvaluator,
            InterviewReportService reportService,
            InterviewMetrics metrics,
            AppProperties appProperties,
            PlatformTransactionManager transactionManager
    ) {
        this.jobRepository = jobRepository;
        this.answerRepository = answerRepository;
        this.questionRepository = questionRepository;
        this.sessionRepository = sessionRepository;
        this.evaluationRepository = evaluationRepository;
        this.answerEvaluator = answerEvaluator;
        this.reportService = reportService;
        this.metrics = metrics;
        this.appProperties = appProperties;
        this.transactionTemplate = new TransactionTemplate(transactionManager);
    }

    public void processJob(UUID jobId, String workerId) {
        ClaimedJobContext context;
        try {
            context = transactionTemplate.execute(status -> claimJob(jobId, workerId));
        } catch (OptimisticLockingFailureException ex) {
            log.debug("Job already claimed by another worker jobId={}", jobId);
            return;
        }

        if (context == null) {
            return;
        }

        if (context.alreadyEvaluated()) {
            transactionTemplate.executeWithoutResult(status -> completeAlreadyEvaluatedJob(jobId, context.sessionId()));
            return;
        }

        if (context.skippedAnswer()) {
            transactionTemplate.executeWithoutResult(status -> completeSkippedJob(jobId, context.sessionId()));
            return;
        }

        try {
            AnswerEvaluationResult result = answerEvaluator.evaluate(context.evaluationRequest());
            transactionTemplate.executeWithoutResult(status ->
                    persistSuccessAndCompleteJob(jobId, context.sessionId(), context.answerId(), result));
        } catch (Exception ex) {
            boolean retryable = !(ex instanceof ExternalServiceException ext) || ext.isRetryable();
            String errorSummary = LogSanitizer.summarizeError(ex);
            log.warn("Evaluation job failed jobId={} answerId={} retryable={} error={}",
                    jobId, context.answerId(), retryable, errorSummary);
            transactionTemplate.executeWithoutResult(status ->
                    handleFailure(jobId, context.sessionId(), context.answerId(), retryable, errorSummary));
        }
    }

    private ClaimedJobContext claimJob(UUID jobId, String workerId) {
        Optional<EvaluationJob> optionalJob = jobRepository.findById(jobId);
        if (optionalJob.isEmpty()) {
            return null;
        }
        EvaluationJob job = optionalJob.get();
        Instant now = Instant.now();
        if (job.getStatus() != EvaluationJobStatus.PENDING || job.getNextAttemptAt().isAfter(now)) {
            return null;
        }

        job.markProcessing(workerId, now);
        jobRepository.saveAndFlush(job);

        Optional<AnswerEvaluation> existingEval = evaluationRepository.findByAnswerId(job.getAnswerId());
        if (existingEval.isPresent() && existingEval.get().getStatus() == EvaluationStatus.COMPLETED) {
            return new ClaimedJobContext(job.getSessionId(), job.getAnswerId(), true, false, null);
        }

        InterviewAnswer answer = answerRepository.findById(job.getAnswerId())
                .orElseThrow(() -> new IllegalStateException("Answer not found for evaluation job: " + job.getAnswerId()));
        if (answer.getStatus() == AnswerStatus.SKIPPED) {
            return new ClaimedJobContext(job.getSessionId(), job.getAnswerId(), false, true, null);
        }

        InterviewQuestion question = questionRepository.findById(answer.getQuestionId())
                .orElseThrow(() -> new IllegalStateException("Question not found for answer: " + answer.getId()));
        InterviewSession session = sessionRepository.findById(answer.getSessionId())
                .orElseThrow(() -> new IllegalStateException("Session not found for answer: " + answer.getId()));

        AnswerEvaluationRequest evalRequest = new AnswerEvaluationRequest(
                session.getId(),
                question.getId(),
                session.getTargetRole(),
                question.getTopic(),
                question.getDifficulty(),
                question.getQuestionText(),
                question.getEvaluationCriteria(),
                answer.getTranscript(),
                session.getLastInteractionId()
        );
        return new ClaimedJobContext(job.getSessionId(), job.getAnswerId(), false, false, evalRequest);
    }

    private void completeAlreadyEvaluatedJob(UUID jobId, UUID sessionId) {
        EvaluationJob job = jobRepository.findById(jobId).orElse(null);
        if (job != null && job.getStatus() != EvaluationJobStatus.COMPLETED) {
            job.markCompleted();
            jobRepository.save(job);
            metrics.incrementJobCompleted();
        }
        finalizeSessionIfReady(sessionId);
    }

    private void completeSkippedJob(UUID jobId, UUID sessionId) {
        EvaluationJob job = jobRepository.findById(jobId).orElse(null);
        if (job != null) {
            job.markCompleted();
            jobRepository.save(job);
            metrics.incrementJobCompleted();
        }
        finalizeSessionIfReady(sessionId);
    }

    private void persistSuccessAndCompleteJob(
            UUID jobId,
            UUID sessionId,
            UUID answerId,
            AnswerEvaluationResult result
    ) {
        GeminiEvaluationPayload payload = result.payload();
        if (evaluationRepository.findByAnswerId(answerId).isEmpty()) {
            AnswerEvaluation evaluation = new AnswerEvaluation(
                    UUID.randomUUID(),
                    answerId,
                    payload.technicalAccuracy(),
                    payload.depth(),
                    payload.relevance(),
                    payload.clarity(),
                    payload.communication(),
                    payload.overallScore(),
                    payload.strengths(),
                    payload.weaknesses(),
                    payload.feedback(),
                    payload.suggestions(),
                    EvaluationStatus.COMPLETED,
                    result.providerName(),
                    Instant.now()
            );
            evaluationRepository.saveAndFlush(evaluation);
        }

        if (result.interactionId() != null && !result.interactionId().isBlank()) {
            InterviewSession session = sessionRepository.findById(sessionId)
                    .orElseThrow(() -> new IllegalStateException("InterviewSession missing during completion: " + sessionId));
            session.updateLastInteractionId(result.interactionId());
            sessionRepository.saveAndFlush(session);
        }

        EvaluationJob job = jobRepository.findById(jobId)
                .orElseThrow(() -> new IllegalStateException("EvaluationJob missing during completion: " + jobId));
        job.markCompleted();
        jobRepository.saveAndFlush(job);
        metrics.incrementJobCompleted();

        finalizeSessionIfReady(sessionId);
    }

    private void handleFailure(
            UUID jobId,
            UUID sessionId,
            UUID answerId,
            boolean retryable,
            String errorSummary
    ) {
        EvaluationJob job = jobRepository.findById(jobId).orElse(null);
        if (job == null) {
            return;
        }

        if (retryable && job.canRetry()) {
            long delaySeconds = computeBackoffSeconds(job.getAttempts());
            job.scheduleRetry(errorSummary, Instant.now().plusSeconds(delaySeconds));
            jobRepository.saveAndFlush(job);
            metrics.incrementJobRetried();
            return;
        }

        if (evaluationRepository.findByAnswerId(answerId).isEmpty()) {
            AnswerEvaluation failedEval = new AnswerEvaluation(
                    UUID.randomUUID(),
                    answerId,
                    0, 0, 0, 0, 0, 0,
                    List.of(),
                    List.of("Answer evaluation could not be completed."),
                    "Evaluation failed permanently after " + job.getAttempts() + " attempt(s).",
                    List.of(),
                    EvaluationStatus.FAILED,
                    "unavailable",
                    Instant.now()
            );
            evaluationRepository.saveAndFlush(failedEval);
        }

        job.markFailed(errorSummary);
        jobRepository.saveAndFlush(job);
        metrics.incrementJobFailed();

        finalizeSessionIfReady(sessionId);
    }

    public void finalizeSessionIfReady(UUID sessionId) {
        InterviewSession session = sessionRepository.findById(sessionId).orElse(null);
        if (session == null || session.getStatus() != SessionStatus.EVALUATION_PENDING) {
            return;
        }

        List<EvaluationJob> jobs = jobRepository.findBySessionId(sessionId);
        boolean hasOpenJobs = jobs.stream().anyMatch(j ->
                j.getStatus() == EvaluationJobStatus.PENDING
                        || j.getStatus() == EvaluationJobStatus.PROCESSING);
        if (hasOpenJobs) {
            return;
        }

        long completedCount = jobs.stream().filter(j -> j.getStatus() == EvaluationJobStatus.COMPLETED).count();
        long failedCount = jobs.stream().filter(j -> j.getStatus() == EvaluationJobStatus.FAILED).count();

        if (completedCount == 0 && failedCount > 0) {
            session.fail();
            sessionRepository.saveAndFlush(session);
            return;
        }

        session.complete(Instant.now());
        sessionRepository.saveAndFlush(session);
        metrics.incrementSessionCompleted();
        reportService.generateOrGetReport(sessionId);
    }

    private long computeBackoffSeconds(int attempt) {
        long base = Math.max(1, appProperties.evaluation().worker().baseBackoffSeconds());
        long max = Math.max(base, appProperties.evaluation().worker().maxBackoffSeconds());
        long exponent = Math.max(0, Math.min(10, attempt - 1));
        long delay = base * (1L << exponent);
        return Math.min(max, delay);
    }

    private record ClaimedJobContext(
            UUID sessionId,
            UUID answerId,
            boolean alreadyEvaluated,
            boolean skippedAnswer,
            AnswerEvaluationRequest evaluationRequest
    ) {}
}
