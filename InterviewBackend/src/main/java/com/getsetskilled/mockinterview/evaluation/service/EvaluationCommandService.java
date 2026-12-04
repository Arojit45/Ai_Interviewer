package com.getsetskilled.mockinterview.evaluation.service;

import com.getsetskilled.mockinterview.answer.entity.AnswerStatus;
import com.getsetskilled.mockinterview.answer.entity.InterviewAnswer;
import com.getsetskilled.mockinterview.answer.repository.InterviewAnswerRepository;
import com.getsetskilled.mockinterview.common.exception.InvalidStateTransitionException;
import com.getsetskilled.mockinterview.evaluation.dto.EvaluationStatusResponse;
import com.getsetskilled.mockinterview.evaluation.dto.EvaluationStatusResponse.JobDetail;
import com.getsetskilled.mockinterview.evaluation.dto.TriggerEvaluationResponse;
import com.getsetskilled.mockinterview.evaluation.entity.EvaluationJob;
import com.getsetskilled.mockinterview.evaluation.entity.EvaluationJobStatus;
import com.getsetskilled.mockinterview.evaluation.repository.EvaluationJobRepository;
import com.getsetskilled.mockinterview.report.repository.InterviewReportRepository;
import com.getsetskilled.mockinterview.session.entity.InterviewSession;
import com.getsetskilled.mockinterview.session.entity.SessionStatus;
import com.getsetskilled.mockinterview.session.repository.InterviewSessionRepository;
import com.getsetskilled.mockinterview.session.service.SessionAccessService;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class EvaluationCommandService {

    private final SessionAccessService sessionAccessService;
    private final InterviewSessionRepository sessionRepository;
    private final InterviewAnswerRepository answerRepository;
    private final EvaluationJobRepository jobRepository;
    private final EvaluationJobDispatcher jobDispatcher;
    private final InterviewReportRepository reportRepository;
    private final AnswerEvaluationProcessor evaluationProcessor;

    public EvaluationCommandService(
            SessionAccessService sessionAccessService,
            InterviewSessionRepository sessionRepository,
            InterviewAnswerRepository answerRepository,
            EvaluationJobRepository jobRepository,
            EvaluationJobDispatcher jobDispatcher,
            InterviewReportRepository reportRepository,
            AnswerEvaluationProcessor evaluationProcessor
    ) {
        this.sessionAccessService = sessionAccessService;
        this.sessionRepository = sessionRepository;
        this.answerRepository = answerRepository;
        this.jobRepository = jobRepository;
        this.jobDispatcher = jobDispatcher;
        this.reportRepository = reportRepository;
        this.evaluationProcessor = evaluationProcessor;
    }

    @Transactional(readOnly = true)
    public EvaluationStatusResponse getEvaluationStatus(UUID sessionId, String candidateId) {
        InterviewSession session = sessionAccessService.requireOwnedSession(sessionId, candidateId);
        List<InterviewAnswer> answers = answerRepository.findBySessionIdOrderBySubmittedAtAsc(sessionId);
        List<EvaluationJob> jobs = jobRepository.findBySessionId(sessionId);

        int submittedCount = (int) answers.stream().filter(a -> a.getStatus() == AnswerStatus.SUBMITTED).count();
        int skippedCount = (int) answers.stream().filter(a -> a.getStatus() == AnswerStatus.SKIPPED).count();

        long pending = jobs.stream().filter(j -> j.getStatus() == EvaluationJobStatus.PENDING).count();
        long processing = jobs.stream().filter(j -> j.getStatus() == EvaluationJobStatus.PROCESSING).count();
        long completed = jobs.stream().filter(j -> j.getStatus() == EvaluationJobStatus.COMPLETED).count();
        long failed = jobs.stream().filter(j -> j.getStatus() == EvaluationJobStatus.FAILED).count();
        boolean reportReady = reportRepository.findBySessionId(sessionId).isPresent();

        List<JobDetail> jobDetails = jobs.stream()
                .map(j -> new JobDetail(
                        j.getId(),
                        j.getAnswerId(),
                        j.getStatus().name(),
                        j.getAttempts(),
                        j.getMaxAttempts(),
                        j.getStatus() == EvaluationJobStatus.FAILED
                                ? "Evaluation could not be completed. Please try again."
                                : null
                ))
                .toList();

        return new EvaluationStatusResponse(
                session.getId(),
                session.getStatus(),
                session.getTotalQuestions(),
                submittedCount,
                skippedCount,
                pending,
                processing,
                completed,
                failed,
                reportReady,
                jobDetails
        );
    }

    @Transactional
    public TriggerEvaluationResponse triggerEvaluation(UUID sessionId, String candidateId) {
        InterviewSession session = sessionAccessService.requireOwnedSessionWritable(sessionId, candidateId);
        if (session.getStatus() == SessionStatus.CANCELLED) {
            throw new InvalidStateTransitionException("Cannot evaluate a cancelled interview session.");
        }
        if (session.getStatus() == SessionStatus.CREATED) {
            throw new InvalidStateTransitionException("Cannot evaluate a session that has not started.");
        }

        List<InterviewAnswer> submittedAnswers = answerRepository.findBySessionIdAndStatus(
                sessionId, AnswerStatus.SUBMITTED);

        int newlyQueued = 0;
        int retriedFailed = 0;
        Instant now = Instant.now();

        for (InterviewAnswer answer : submittedAnswers) {
            Optional<EvaluationJob> existingJob = jobRepository.findByAnswerId(answer.getId());
            if (existingJob.isEmpty()) {
                jobDispatcher.enqueueForAnswer(sessionId, answer.getId());
                newlyQueued++;
            } else if (existingJob.get().getStatus() == EvaluationJobStatus.FAILED) {
                existingJob.get().resetForManualRetry(now);
                jobRepository.save(existingJob.get());
                retriedFailed++;
            }
        }

        if (session.getStatus() == SessionStatus.FAILED && (newlyQueued > 0 || retriedFailed > 0)) {
            session.markEvaluationPending();
            sessionRepository.save(session);
        } else if (session.getStatus() == SessionStatus.IN_PROGRESS && !session.hasRemainingQuestions()) {
            session.markEvaluationPending();
            sessionRepository.save(session);
            evaluationProcessor.finalizeSessionIfReady(sessionId);
        } else if (session.getStatus() == SessionStatus.EVALUATION_PENDING) {
            evaluationProcessor.finalizeSessionIfReady(sessionId);
        }

        InterviewSession refreshed = sessionRepository.findById(sessionId).orElse(session);
        return new TriggerEvaluationResponse(
                sessionId,
                refreshed.getStatus(),
                newlyQueued,
                retriedFailed
        );
    }
}
