package com.getsetskilled.mockinterview.report.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.getsetskilled.mockinterview.answer.entity.AnswerStatus;
import com.getsetskilled.mockinterview.answer.entity.InterviewAnswer;
import com.getsetskilled.mockinterview.answer.repository.InterviewAnswerRepository;
import com.getsetskilled.mockinterview.common.exception.InvalidStateTransitionException;
import com.getsetskilled.mockinterview.common.exception.ResourceNotFoundException;
import com.getsetskilled.mockinterview.evaluation.entity.AnswerEvaluation;
import com.getsetskilled.mockinterview.evaluation.entity.EvaluationStatus;
import com.getsetskilled.mockinterview.evaluation.repository.AnswerEvaluationRepository;
import com.getsetskilled.mockinterview.question.entity.InterviewQuestion;
import com.getsetskilled.mockinterview.question.repository.InterviewQuestionRepository;
import com.getsetskilled.mockinterview.report.dto.InterviewReportResponse;
import com.getsetskilled.mockinterview.report.dto.TopicBreakdownDto;
import com.getsetskilled.mockinterview.report.entity.InterviewReport;
import com.getsetskilled.mockinterview.report.repository.InterviewReportRepository;
import com.getsetskilled.mockinterview.session.entity.InterviewSession;
import com.getsetskilled.mockinterview.session.entity.SessionStatus;
import com.getsetskilled.mockinterview.session.repository.InterviewSessionRepository;
import com.getsetskilled.mockinterview.session.service.SessionAccessService;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class InterviewReportService {

    private static final TypeReference<List<TopicBreakdownDto>> BREAKDOWN_LIST_TYPE = new TypeReference<>() {};

    private final SessionAccessService sessionAccessService;
    private final InterviewSessionRepository sessionRepository;
    private final InterviewQuestionRepository questionRepository;
    private final InterviewAnswerRepository answerRepository;
    private final AnswerEvaluationRepository evaluationRepository;
    private final InterviewReportRepository reportRepository;
    private final ObjectMapper objectMapper;

    public InterviewReportService(
            SessionAccessService sessionAccessService,
            InterviewSessionRepository sessionRepository,
            InterviewQuestionRepository questionRepository,
            InterviewAnswerRepository answerRepository,
            AnswerEvaluationRepository evaluationRepository,
            InterviewReportRepository reportRepository,
            ObjectMapper objectMapper
    ) {
        this.sessionAccessService = sessionAccessService;
        this.sessionRepository = sessionRepository;
        this.questionRepository = questionRepository;
        this.answerRepository = answerRepository;
        this.evaluationRepository = evaluationRepository;
        this.reportRepository = reportRepository;
        this.objectMapper = objectMapper;
    }

    @Transactional(readOnly = true)
    public InterviewReportResponse getReport(UUID sessionId, String candidateId) {
        InterviewSession session = sessionAccessService.requireOwnedSession(sessionId, candidateId);
        if (session.getStatus() != SessionStatus.COMPLETED) {
            throw new InvalidStateTransitionException(
                    "Interview report is not available until session is COMPLETED. Current status: "
                            + session.getStatus());
        }

        InterviewReport report = reportRepository.findBySessionId(sessionId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Interview report has not been generated yet for session: " + sessionId));

        List<InterviewAnswer> answers = answerRepository.findBySessionIdOrderBySubmittedAtAsc(sessionId);
        int answeredCount = (int) answers.stream().filter(a -> a.getStatus() == AnswerStatus.SUBMITTED).count();
        int skippedCount = (int) answers.stream().filter(a -> a.getStatus() == AnswerStatus.SKIPPED).count();

        return toResponse(report, session, answeredCount, skippedCount);
    }

    @Transactional
    public InterviewReport generateOrGetReport(UUID sessionId) {
        Optional<InterviewReport> existing = reportRepository.findBySessionId(sessionId);
        if (existing.isPresent()) {
            return existing.get();
        }

        InterviewSession session = sessionRepository.findById(sessionId)
                .orElseThrow(() -> new ResourceNotFoundException("Interview session not found: " + sessionId));

        List<InterviewQuestion> questions = questionRepository.findBySessionIdOrderByQuestionOrderAsc(sessionId);
        List<InterviewAnswer> answers = answerRepository.findBySessionIdOrderBySubmittedAtAsc(sessionId);
        Map<UUID, InterviewAnswer> answersByQuestionId = answers.stream()
                .collect(Collectors.toMap(InterviewAnswer::getQuestionId, Function.identity()));

        List<UUID> submittedAnswerIds = answers.stream()
                .filter(a -> a.getStatus() == AnswerStatus.SUBMITTED)
                .map(InterviewAnswer::getId)
                .toList();

        Map<UUID, AnswerEvaluation> evalByAnswerId = submittedAnswerIds.isEmpty()
                ? Map.of()
                : evaluationRepository.findByAnswerIdIn(submittedAnswerIds).stream()
                        .collect(Collectors.toMap(AnswerEvaluation::getAnswerId, Function.identity()));

        Map<String, TopicAccumulator> topicAccumulators = new LinkedHashMap<>();
        Set<String> strengths = new LinkedHashSet<>();
        Set<String> improvementAreas = new LinkedHashSet<>();
        Set<String> recommendations = new LinkedHashSet<>();

        int evaluatedCount = 0;
        int totalEvaluatedScore = 0;
        int answeredCount = 0;
        int skippedCount = 0;

        for (InterviewQuestion question : questions) {
            TopicAccumulator acc = topicAccumulators.computeIfAbsent(
                    question.getTopic(), k -> new TopicAccumulator(question.getTopic()));
            acc.questionCount++;

            InterviewAnswer answer = answersByQuestionId.get(question.getId());
            if (answer == null || answer.getStatus() == AnswerStatus.SKIPPED) {
                if (answer != null) {
                    skippedCount++;
                    acc.skippedCount++;
                }
                improvementAreas.add("Practice answering questions on " + question.getTopic()
                        + " rather than skipping them.");
                continue;
            }

            answeredCount++;
            acc.answeredCount++;

            AnswerEvaluation evaluation = evalByAnswerId.get(answer.getId());
            if (evaluation != null && evaluation.getStatus() == EvaluationStatus.COMPLETED) {
                evaluatedCount++;
                totalEvaluatedScore += evaluation.getOverallScore();
                acc.evaluatedScoreSum += evaluation.getOverallScore();
                acc.evaluatedCount++;
                strengths.addAll(evaluation.getStrengths());
                improvementAreas.addAll(evaluation.getWeaknesses());
                recommendations.addAll(evaluation.getSuggestions());
            } else {
                improvementAreas.add("Evaluation incomplete for question #" + question.getQuestionOrder()
                        + " (" + question.getTopic() + ").");
            }
        }

        // Penalize skipped questions proportionally across totalQuestions when at least one question exists
        int totalQuestions = Math.max(1, questions.size());
        int overallScore = evaluatedCount == 0
                ? 0
                : (int) Math.round((double) totalEvaluatedScore / totalQuestions);

        List<TopicBreakdownDto> breakdown = topicAccumulators.values().stream()
                .map(TopicAccumulator::toDto)
                .toList();

        if (strengths.isEmpty()) {
            strengths.add(answeredCount == 0
                    ? "Completed the interview workflow setup."
                    : "Completed " + answeredCount + " question(s) in the mock interview.");
        }
        if (improvementAreas.isEmpty()) {
            improvementAreas.add("Continue deepening system-level tradeoff explanations and edge-case analysis.");
        }
        if (recommendations.isEmpty()) {
            recommendations.add("Review weak topics and rehearse concise 60-90 second structured technical explanations.");
        }

        String summary = buildSummary(session, overallScore, answeredCount, skippedCount, evaluatedCount, questions.size());

        InterviewReport report = new InterviewReport(
                UUID.randomUUID(),
                sessionId,
                overallScore,
                summary,
                limitList(strengths, 8),
                limitList(improvementAreas, 8),
                limitList(recommendations, 8),
                serializeBreakdown(breakdown),
                Instant.now()
        );
        return reportRepository.save(report);
    }

    private String buildSummary(
            InterviewSession session,
            int overallScore,
            int answeredCount,
            int skippedCount,
            int evaluatedCount,
            int totalQuestions
    ) {
        String band;
        if (overallScore >= 80) {
            band = "Strong performance";
        } else if (overallScore >= 60) {
            band = "Solid foundational performance with room for deeper precision";
        } else if (overallScore >= 40) {
            band = "Developing performance requiring targeted practice";
        } else {
            band = "Needs foundational reinforcement";
        }

        return String.format(
                "%s for %s (%s difficulty). Scored %d/100 across %d questions (%d answered, %d skipped, %d evaluated).",
                band,
                session.getTargetRole(),
                session.getDifficulty(),
                overallScore,
                totalQuestions,
                answeredCount,
                skippedCount,
                evaluatedCount
        );
    }

    private List<String> limitList(Set<String> items, int max) {
        List<String> list = new ArrayList<>();
        for (String item : items) {
            if (list.size() >= max) {
                break;
            }
            list.add(item);
        }
        return list;
    }

    private String serializeBreakdown(List<TopicBreakdownDto> breakdown) {
        try {
            return objectMapper.writeValueAsString(breakdown);
        } catch (JsonProcessingException ex) {
            throw new IllegalStateException("Failed to serialize topic breakdown", ex);
        }
    }

    private List<TopicBreakdownDto> deserializeBreakdown(String json) {
        try {
            return objectMapper.readValue(json, BREAKDOWN_LIST_TYPE);
        } catch (JsonProcessingException ex) {
            throw new IllegalStateException("Failed to deserialize topic breakdown", ex);
        }
    }

    private InterviewReportResponse toResponse(
            InterviewReport report,
            InterviewSession session,
            int answeredCount,
            int skippedCount
    ) {
        return new InterviewReportResponse(
                report.getId(),
                report.getSessionId(),
                session.getTargetRole(),
                session.getDifficulty().name(),
                session.getTotalQuestions(),
                answeredCount,
                skippedCount,
                report.getOverallScore(),
                report.getOverallSummary(),
                report.getStrengths(),
                report.getImprovementAreas(),
                report.getRecommendations(),
                deserializeBreakdown(report.getTopicBreakdownJson()),
                report.getGeneratedAt()
        );
    }

    private static final class TopicAccumulator {
        private final String topic;
        private int questionCount;
        private int answeredCount;
        private int skippedCount;
        private int evaluatedScoreSum;
        private int evaluatedCount;

        private TopicAccumulator(String topic) {
            this.topic = topic;
        }

        private TopicBreakdownDto toDto() {
            Integer avg = evaluatedCount == 0
                    ? null
                    : (int) Math.round((double) evaluatedScoreSum / evaluatedCount);
            return new TopicBreakdownDto(topic, questionCount, answeredCount, skippedCount, avg);
        }
    }
}
