package com.getsetskilled.mockinterview.session.service;

import com.getsetskilled.mockinterview.common.observability.InterviewMetrics;
import com.getsetskilled.mockinterview.evaluation.entity.EvaluationJobStatus;
import com.getsetskilled.mockinterview.evaluation.repository.EvaluationJobRepository;
import com.getsetskilled.mockinterview.evaluation.service.AnswerEvaluationProcessor;
import com.getsetskilled.mockinterview.question.entity.InterviewQuestion;
import com.getsetskilled.mockinterview.question.provider.GeneratedQuestion;
import com.getsetskilled.mockinterview.question.provider.QuestionGenerationRequest;
import com.getsetskilled.mockinterview.question.provider.QuestionProvider;
import com.getsetskilled.mockinterview.question.provider.TopicNormalizer;
import com.getsetskilled.mockinterview.question.repository.InterviewQuestionRepository;
import com.getsetskilled.mockinterview.report.service.InterviewReportService;
import com.getsetskilled.mockinterview.session.dto.CreateSessionRequest;
import com.getsetskilled.mockinterview.session.dto.SessionResponse;
import com.getsetskilled.mockinterview.session.dto.SessionSummaryResponse;
import com.getsetskilled.mockinterview.session.entity.InterviewSession;
import com.getsetskilled.mockinterview.session.entity.SessionStatus;
import com.getsetskilled.mockinterview.session.mapper.SessionMapper;
import com.getsetskilled.mockinterview.session.repository.InterviewSessionRepository;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class InterviewSessionService {

    private final InterviewSessionRepository sessionRepository;
    private final InterviewQuestionRepository questionRepository;
    private final EvaluationJobRepository evaluationJobRepository;
    private final SessionAccessService sessionAccessService;
    private final QuestionProvider questionProvider;
    private final SessionMapper sessionMapper;
    private final AnswerEvaluationProcessor evaluationProcessor;
    private final InterviewReportService reportService;
    private final InterviewMetrics metrics;

    public InterviewSessionService(
            InterviewSessionRepository sessionRepository,
            InterviewQuestionRepository questionRepository,
            EvaluationJobRepository evaluationJobRepository,
            SessionAccessService sessionAccessService,
            QuestionProvider questionProvider,
            SessionMapper sessionMapper,
            AnswerEvaluationProcessor evaluationProcessor,
            InterviewReportService reportService,
            InterviewMetrics metrics
    ) {
        this.sessionRepository = sessionRepository;
        this.questionRepository = questionRepository;
        this.evaluationJobRepository = evaluationJobRepository;
        this.sessionAccessService = sessionAccessService;
        this.questionProvider = questionProvider;
        this.sessionMapper = sessionMapper;
        this.evaluationProcessor = evaluationProcessor;
        this.reportService = reportService;
        this.metrics = metrics;
    }

    @Transactional
    public SessionResponse createSession(CreateSessionRequest request, String candidateId) {
        List<String> normalizedTopics = request.topics().stream()
                .map(TopicNormalizer::normalize)
                .filter(t -> !t.isBlank())
                .distinct()
                .toList();

        List<GeneratedQuestion> generated = questionProvider.generateQuestions(
                new QuestionGenerationRequest(
                        normalizedTopics,
                        request.targetRole().trim(),
                        request.difficulty(),
                        request.questionCount()
                )
        );

        UUID sessionId = UUID.randomUUID();
        InterviewSession session = new InterviewSession(
                sessionId,
                candidateId,
                normalizedTopics,
                request.targetRole().trim(),
                request.difficulty(),
                generated.size()
        );
        InterviewSession savedSession = sessionRepository.saveAndFlush(session);

        List<InterviewQuestion> questionEntities = new ArrayList<>(generated.size());
        for (int i = 0; i < generated.size(); i++) {
            GeneratedQuestion g = generated.get(i);
            questionEntities.add(new InterviewQuestion(
                    UUID.randomUUID(),
                    sessionId,
                    g.questionText(),
                    g.category(),
                    g.topic(),
                    g.difficulty(),
                    i + 1,
                    g.evaluationCriteria(),
                    g.providerName(),
                    g.providerMetadata()
            ));
        }
        questionRepository.saveAll(questionEntities);
        metrics.incrementSessionCreated();

        return sessionMapper.toResponse(savedSession);
    }

    @Transactional(readOnly = true)
    public SessionResponse getSession(UUID sessionId, String candidateId) {
        InterviewSession session = sessionAccessService.requireOwnedSession(sessionId, candidateId);
        return sessionMapper.toResponse(session);
    }

    @Transactional(readOnly = true)
    public Page<SessionSummaryResponse> listSessions(String candidateId, SessionStatus status, Pageable pageable) {
        Page<InterviewSession> page = (status == null)
                ? sessionRepository.findByCandidateId(candidateId, pageable)
                : sessionRepository.findByCandidateIdAndStatus(candidateId, status, pageable);
        return page.map(sessionMapper::toSummaryResponse);
    }

    @Transactional
    public SessionResponse startSession(UUID sessionId, String candidateId) {
        InterviewSession session = sessionAccessService.requireOwnedSessionWritable(sessionId, candidateId);
        session.start(Instant.now());
        InterviewSession saved = sessionRepository.saveAndFlush(session);
        return sessionMapper.toResponse(saved);
    }

    @Transactional
    public SessionResponse completeSession(UUID sessionId, String candidateId) {
        InterviewSession session = sessionAccessService.requireOwnedSessionWritable(sessionId, candidateId);

        if (session.getStatus() == SessionStatus.EVALUATION_PENDING) {
            evaluationProcessor.finalizeSessionIfReady(sessionId);
            InterviewSession updated = sessionAccessService.requireOwnedSessionWritable(sessionId, candidateId);
            return sessionMapper.toResponse(updated);
        }

        long openJobs = evaluationJobRepository.countBySessionIdAndStatus(sessionId, EvaluationJobStatus.PENDING)
                + evaluationJobRepository.countBySessionIdAndStatus(sessionId, EvaluationJobStatus.PROCESSING);

        if (openJobs > 0) {
            session.markEvaluationPending();
            InterviewSession saved = sessionRepository.saveAndFlush(session);
            return sessionMapper.toResponse(saved);
        }

        long failedJobs = evaluationJobRepository.countBySessionIdAndStatus(sessionId, EvaluationJobStatus.FAILED);
        long completedJobs = evaluationJobRepository.countBySessionIdAndStatus(sessionId, EvaluationJobStatus.COMPLETED);
        if (completedJobs == 0 && failedJobs > 0) {
            session.fail();
            InterviewSession saved = sessionRepository.saveAndFlush(session);
            return sessionMapper.toResponse(saved);
        }

        session.complete(Instant.now());
        InterviewSession saved = sessionRepository.saveAndFlush(session);
        metrics.incrementSessionCompleted();
        reportService.generateOrGetReport(sessionId);
        return sessionMapper.toResponse(saved);
    }

    @Transactional
    public SessionResponse cancelSession(UUID sessionId, String candidateId) {
        InterviewSession session = sessionAccessService.requireOwnedSessionWritable(sessionId, candidateId);
        session.cancel();
        InterviewSession saved = sessionRepository.saveAndFlush(session);
        return sessionMapper.toResponse(saved);
    }
}
