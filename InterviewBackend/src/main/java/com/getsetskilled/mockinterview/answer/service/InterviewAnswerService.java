package com.getsetskilled.mockinterview.answer.service;

import com.getsetskilled.mockinterview.answer.dto.AnswerDetailResponse;
import com.getsetskilled.mockinterview.answer.dto.AnswerResponse;
import com.getsetskilled.mockinterview.answer.dto.SubmitAnswerRequest;
import com.getsetskilled.mockinterview.answer.entity.InterviewAnswer;
import com.getsetskilled.mockinterview.answer.repository.InterviewAnswerRepository;
import com.getsetskilled.mockinterview.common.exception.ConflictException;
import com.getsetskilled.mockinterview.common.exception.InvalidStateTransitionException;
import com.getsetskilled.mockinterview.common.exception.ResourceNotFoundException;
import com.getsetskilled.mockinterview.common.exception.ValidationException;
import com.getsetskilled.mockinterview.config.AppProperties;
import com.getsetskilled.mockinterview.evaluation.dto.AnswerEvaluationResponse;
import com.getsetskilled.mockinterview.evaluation.entity.AnswerEvaluation;
import com.getsetskilled.mockinterview.evaluation.entity.EvaluationJob;
import com.getsetskilled.mockinterview.evaluation.entity.EvaluationJobStatus;
import com.getsetskilled.mockinterview.evaluation.repository.AnswerEvaluationRepository;
import com.getsetskilled.mockinterview.evaluation.repository.EvaluationJobRepository;
import com.getsetskilled.mockinterview.evaluation.service.EvaluationJobDispatcher;
import com.getsetskilled.mockinterview.question.entity.InterviewQuestion;
import com.getsetskilled.mockinterview.question.repository.InterviewQuestionRepository;
import com.getsetskilled.mockinterview.session.entity.InterviewSession;
import com.getsetskilled.mockinterview.session.entity.SessionStatus;
import com.getsetskilled.mockinterview.session.repository.InterviewSessionRepository;
import com.getsetskilled.mockinterview.session.service.SessionAccessService;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class InterviewAnswerService {

    public record SubmissionResult(AnswerResponse response, boolean created) {}

    private final SessionAccessService sessionAccessService;
    private final InterviewSessionRepository sessionRepository;
    private final InterviewQuestionRepository questionRepository;
    private final InterviewAnswerRepository answerRepository;
    private final EvaluationJobRepository jobRepository;
    private final AnswerEvaluationRepository evaluationRepository;
    private final EvaluationJobDispatcher jobDispatcher;
    private final AppProperties appProperties;

    public InterviewAnswerService(
            SessionAccessService sessionAccessService,
            InterviewSessionRepository sessionRepository,
            InterviewQuestionRepository questionRepository,
            InterviewAnswerRepository answerRepository,
            EvaluationJobRepository jobRepository,
            AnswerEvaluationRepository evaluationRepository,
            EvaluationJobDispatcher jobDispatcher,
            AppProperties appProperties
    ) {
        this.sessionAccessService = sessionAccessService;
        this.sessionRepository = sessionRepository;
        this.questionRepository = questionRepository;
        this.answerRepository = answerRepository;
        this.jobRepository = jobRepository;
        this.evaluationRepository = evaluationRepository;
        this.jobDispatcher = jobDispatcher;
        this.appProperties = appProperties;
    }

    @Transactional
    public SubmissionResult submitAnswer(UUID sessionId, SubmitAnswerRequest request, String candidateId) {
        String trimmedKey = request.idempotencyKey().trim();
        String trimmedTranscript = request.transcript().trim();
        int maxLen = appProperties.requestLimits().maxTranscriptLength();
        if (trimmedTranscript.length() > maxLen) {
            throw new ValidationException("Transcript exceeds maximum allowed length of " + maxLen + " characters.");
        }

        InterviewSession session = sessionAccessService.requireOwnedSessionWritable(sessionId, candidateId);

        // Idempotent replay check before state/question checks
        Optional<InterviewAnswer> existingByKey =
                answerRepository.findBySessionIdAndIdempotencyKey(sessionId, trimmedKey);
        if (existingByKey.isPresent()) {
            InterviewAnswer existing = existingByKey.get();
            if (!existing.getQuestionId().equals(request.questionId())) {
                throw new ConflictException(
                        "Idempotency key already used for a different question in this session.");
            }
            EvaluationJobStatus jobStatus = jobRepository.findByAnswerId(existing.getId())
                    .map(EvaluationJob::getStatus)
                    .orElse(null);
            return new SubmissionResult(toResponse(existing, jobStatus), false);
        }

        if (session.getStatus() != SessionStatus.IN_PROGRESS) {
            throw new InvalidStateTransitionException(
                    "Answers can only be submitted when session is IN_PROGRESS. Current status: "
                            + session.getStatus());
        }

        InterviewQuestion question = questionRepository.findByIdAndSessionId(request.questionId(), sessionId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Question not found in session: " + request.questionId()));

        if (answerRepository.findBySessionIdAndQuestionId(sessionId, request.questionId()).isPresent()) {
            throw new ConflictException("Question has already been answered or skipped: " + request.questionId());
        }

        int expectedOrder = session.getCurrentQuestionIndex() + 1;
        if (question.getQuestionOrder() != expectedOrder) {
            throw new InvalidStateTransitionException(
                    String.format("Questions must be answered in order. Expected questionOrder=%d but got=%d",
                            expectedOrder, question.getQuestionOrder()));
        }

        InterviewAnswer answer = InterviewAnswer.submitted(
                UUID.randomUUID(),
                sessionId,
                question.getId(),
                trimmedTranscript,
                request.answerDurationSeconds(),
                Instant.now(),
                trimmedKey
        );
        InterviewAnswer savedAnswer = answerRepository.saveAndFlush(answer);
        EvaluationJob job = jobDispatcher.enqueueForAnswer(sessionId, savedAnswer.getId());

        session.advanceQuestionIndex();
        if (!session.hasRemainingQuestions()) {
            session.markEvaluationPending();
        }
        sessionRepository.saveAndFlush(session);

        return new SubmissionResult(toResponse(savedAnswer, job.getStatus()), true);
    }

    @Transactional(readOnly = true)
    public Page<AnswerResponse> listAnswers(UUID sessionId, String candidateId, Pageable pageable) {
        sessionAccessService.requireOwnedSession(sessionId, candidateId);
        Page<InterviewAnswer> answersPage = answerRepository.findBySessionIdOrderBySubmittedAtAsc(sessionId, pageable);

        List<EvaluationJob> jobs = jobRepository.findBySessionId(sessionId);
        Map<UUID, EvaluationJobStatus> jobStatusByAnswerId = jobs.stream()
                .collect(Collectors.toMap(EvaluationJob::getAnswerId, EvaluationJob::getStatus));

        return answersPage.map(a -> toResponse(a, jobStatusByAnswerId.get(a.getId())));
    }

    @Transactional(readOnly = true)
    public AnswerDetailResponse getAnswerDetail(UUID sessionId, UUID answerId, String candidateId) {
        sessionAccessService.requireOwnedSession(sessionId, candidateId);
        InterviewAnswer answer = answerRepository.findByIdAndSessionId(answerId, sessionId)
                .orElseThrow(() -> new ResourceNotFoundException("Answer not found in session: " + answerId));

        InterviewQuestion question = questionRepository.findByIdAndSessionId(answer.getQuestionId(), sessionId)
                .orElseThrow(() -> new ResourceNotFoundException("Question not found for answer: " + answerId));

        EvaluationJobStatus jobStatus = jobRepository.findByAnswerId(answerId)
                .map(EvaluationJob::getStatus)
                .orElse(null);

        AnswerEvaluationResponse evaluationResponse = evaluationRepository.findByAnswerId(answerId)
                .map(this::toEvaluationResponse)
                .orElse(null);

        return new AnswerDetailResponse(
                answer.getId(),
                answer.getSessionId(),
                answer.getQuestionId(),
                question.getQuestionText(),
                question.getTopic(),
                question.getQuestionOrder(),
                answer.getTranscript(),
                answer.getAnswerDurationSeconds(),
                answer.getStatus(),
                answer.getIdempotencyKey(),
                answer.getSubmittedAt(),
                jobStatus,
                evaluationResponse
        );
    }

    private AnswerResponse toResponse(InterviewAnswer answer, EvaluationJobStatus jobStatus) {
        return new AnswerResponse(
                answer.getId(),
                answer.getSessionId(),
                answer.getQuestionId(),
                answer.getTranscript(),
                answer.getAnswerDurationSeconds(),
                answer.getStatus(),
                answer.getIdempotencyKey(),
                answer.getSubmittedAt(),
                jobStatus
        );
    }

    private AnswerEvaluationResponse toEvaluationResponse(AnswerEvaluation eval) {
        return new AnswerEvaluationResponse(
                eval.getId(),
                eval.getAnswerId(),
                eval.getTechnicalAccuracyScore(),
                eval.getDepthScore(),
                eval.getRelevanceScore(),
                eval.getClarityScore(),
                eval.getCommunicationScore(),
                eval.getOverallScore(),
                eval.getStrengths(),
                eval.getWeaknesses(),
                eval.getFeedback(),
                eval.getSuggestions(),
                eval.getStatus(),
                eval.getEvaluatorProvider(),
                eval.getEvaluatedAt()
        );
    }
}
