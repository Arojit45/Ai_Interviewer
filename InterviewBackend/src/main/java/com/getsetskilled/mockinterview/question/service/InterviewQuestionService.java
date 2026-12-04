package com.getsetskilled.mockinterview.question.service;

import com.getsetskilled.mockinterview.answer.entity.InterviewAnswer;
import com.getsetskilled.mockinterview.answer.repository.InterviewAnswerRepository;
import com.getsetskilled.mockinterview.common.exception.ConflictException;
import com.getsetskilled.mockinterview.common.exception.InvalidStateTransitionException;
import com.getsetskilled.mockinterview.common.exception.ResourceNotFoundException;
import com.getsetskilled.mockinterview.common.observability.InterviewMetrics;
import com.getsetskilled.mockinterview.evaluation.entity.EvaluationJobStatus;
import com.getsetskilled.mockinterview.evaluation.repository.EvaluationJobRepository;
import com.getsetskilled.mockinterview.question.dto.QuestionResponse;
import com.getsetskilled.mockinterview.question.dto.SkipQuestionResponse;
import com.getsetskilled.mockinterview.question.entity.InterviewQuestion;
import com.getsetskilled.mockinterview.question.repository.InterviewQuestionRepository;
import com.getsetskilled.mockinterview.report.service.InterviewReportService;
import com.getsetskilled.mockinterview.session.entity.InterviewSession;
import com.getsetskilled.mockinterview.session.entity.SessionStatus;
import com.getsetskilled.mockinterview.session.repository.InterviewSessionRepository;
import com.getsetskilled.mockinterview.session.service.SessionAccessService;
import java.time.Instant;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class InterviewQuestionService {

    private final SessionAccessService sessionAccessService;
    private final InterviewSessionRepository sessionRepository;
    private final InterviewQuestionRepository questionRepository;
    private final InterviewAnswerRepository answerRepository;
    private final EvaluationJobRepository evaluationJobRepository;
    private final InterviewReportService reportService;
    private final InterviewMetrics metrics;

    public InterviewQuestionService(
            SessionAccessService sessionAccessService,
            InterviewSessionRepository sessionRepository,
            InterviewQuestionRepository questionRepository,
            InterviewAnswerRepository answerRepository,
            EvaluationJobRepository evaluationJobRepository,
            InterviewReportService reportService,
            InterviewMetrics metrics
    ) {
        this.sessionAccessService = sessionAccessService;
        this.sessionRepository = sessionRepository;
        this.questionRepository = questionRepository;
        this.answerRepository = answerRepository;
        this.evaluationJobRepository = evaluationJobRepository;
        this.reportService = reportService;
        this.metrics = metrics;
    }

    @Transactional(readOnly = true)
    public Page<QuestionResponse> listQuestions(UUID sessionId, String candidateId, Pageable pageable) {
        sessionAccessService.requireOwnedSession(sessionId, candidateId);
        return questionRepository.findBySessionIdOrderByQuestionOrderAsc(sessionId, pageable)
                .map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public QuestionResponse getCurrentQuestion(UUID sessionId, String candidateId) {
        InterviewSession session = sessionAccessService.requireOwnedSession(sessionId, candidateId);
        if (session.getStatus() != SessionStatus.IN_PROGRESS) {
            throw new InvalidStateTransitionException(
                    "Current question is only available when session is IN_PROGRESS. Current status: "
                            + session.getStatus());
        }
        if (!session.hasRemainingQuestions()) {
            throw new InvalidStateTransitionException("All questions in this session have already been handled.");
        }

        int targetOrder = session.getCurrentQuestionIndex() + 1;
        InterviewQuestion question = questionRepository.findBySessionIdAndQuestionOrder(sessionId, targetOrder)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Question order " + targetOrder + " not found for session: " + sessionId));
        return toResponse(question);
    }

    @Transactional
    public SkipQuestionResponse skipQuestion(UUID sessionId, UUID questionId, String candidateId) {
        InterviewSession session = sessionAccessService.requireOwnedSessionWritable(sessionId, candidateId);
        if (session.getStatus() != SessionStatus.IN_PROGRESS) {
            throw new InvalidStateTransitionException(
                    "Cannot skip a question unless session is IN_PROGRESS. Current status: " + session.getStatus());
        }

        InterviewQuestion question = questionRepository.findByIdAndSessionId(questionId, sessionId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Question not found in session: " + questionId));

        if (answerRepository.findBySessionIdAndQuestionId(sessionId, questionId).isPresent()) {
            throw new ConflictException("Question has already been answered or skipped: " + questionId);
        }

        int expectedOrder = session.getCurrentQuestionIndex() + 1;
        if (question.getQuestionOrder() != expectedOrder) {
            throw new InvalidStateTransitionException(
                    String.format("Questions must be handled in order. Expected questionOrder=%d but got=%d",
                            expectedOrder, question.getQuestionOrder()));
        }

        Instant now = Instant.now();
        InterviewAnswer skippedAnswer = InterviewAnswer.skipped(
                UUID.randomUUID(),
                sessionId,
                questionId,
                now,
                "skip-" + questionId
        );
        answerRepository.saveAndFlush(skippedAnswer);

        session.advanceQuestionIndex();
        if (!session.hasRemainingQuestions()) {
            long openJobs = evaluationJobRepository.countBySessionIdAndStatus(sessionId, EvaluationJobStatus.PENDING)
                    + evaluationJobRepository.countBySessionIdAndStatus(sessionId, EvaluationJobStatus.PROCESSING);
            if (openJobs > 0) {
                session.markEvaluationPending();
            } else {
                long failedJobs = evaluationJobRepository.countBySessionIdAndStatus(sessionId, EvaluationJobStatus.FAILED);
                long completedJobs = evaluationJobRepository.countBySessionIdAndStatus(sessionId, EvaluationJobStatus.COMPLETED);
                if (completedJobs == 0 && failedJobs > 0) {
                    session.fail();
                } else {
                    session.complete(now);
                    metrics.incrementSessionCompleted();
                }
            }
        }

        InterviewSession savedSession = sessionRepository.saveAndFlush(session);
        if (savedSession.getStatus() == SessionStatus.COMPLETED) {
            reportService.generateOrGetReport(sessionId);
        }

        int remaining = Math.max(0, savedSession.getTotalQuestions() - savedSession.getCurrentQuestionIndex());
        return new SkipQuestionResponse(
                skippedAnswer.getId(),
                sessionId,
                questionId,
                savedSession.getStatus(),
                savedSession.getCurrentQuestionIndex(),
                remaining,
                now
        );
    }

    private QuestionResponse toResponse(InterviewQuestion question) {
        return new QuestionResponse(
                question.getId(),
                question.getSessionId(),
                question.getQuestionText(),
                question.getCategory(),
                question.getTopic(),
                question.getDifficulty(),
                question.getQuestionOrder(),
                question.getProviderName()
        );
    }
}
