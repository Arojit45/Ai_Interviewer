package com.getsetskilled.mockinterview.evaluation;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.getsetskilled.mockinterview.answer.dto.SubmitAnswerRequest;
import com.getsetskilled.mockinterview.answer.service.InterviewAnswerService;
import com.getsetskilled.mockinterview.common.exception.ExternalServiceException;
import com.getsetskilled.mockinterview.evaluation.dto.GeminiEvaluationPayload;
import com.getsetskilled.mockinterview.evaluation.entity.AnswerEvaluation;
import com.getsetskilled.mockinterview.evaluation.entity.EvaluationJob;
import com.getsetskilled.mockinterview.evaluation.entity.EvaluationJobStatus;
import com.getsetskilled.mockinterview.evaluation.entity.EvaluationStatus;
import com.getsetskilled.mockinterview.evaluation.repository.AnswerEvaluationRepository;
import com.getsetskilled.mockinterview.evaluation.repository.EvaluationJobRepository;
import com.getsetskilled.mockinterview.evaluation.service.AnswerEvaluationProcessor;
import com.getsetskilled.mockinterview.integration.gemini.AnswerEvaluationResult;
import com.getsetskilled.mockinterview.integration.gemini.AnswerEvaluator;
import com.getsetskilled.mockinterview.question.dto.QuestionResponse;
import com.getsetskilled.mockinterview.question.service.InterviewQuestionService;
import com.getsetskilled.mockinterview.report.repository.InterviewReportRepository;
import com.getsetskilled.mockinterview.session.dto.CreateSessionRequest;
import com.getsetskilled.mockinterview.session.dto.SessionResponse;
import com.getsetskilled.mockinterview.session.entity.DifficultyLevel;
import com.getsetskilled.mockinterview.session.entity.SessionStatus;
import com.getsetskilled.mockinterview.session.repository.InterviewSessionRepository;
import com.getsetskilled.mockinterview.session.service.InterviewSessionService;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

@SpringBootTest
@ActiveProfiles("test")
class AnswerEvaluationProcessorTest {

    @Autowired
    private InterviewSessionService sessionService;

    @Autowired
    private InterviewQuestionService questionService;

    @Autowired
    private InterviewAnswerService answerService;

    @Autowired
    private AnswerEvaluationProcessor processor;

    @Autowired
    private EvaluationJobRepository jobRepository;

    @Autowired
    private AnswerEvaluationRepository evaluationRepository;

    @Autowired
    private InterviewSessionRepository sessionRepository;

    @Autowired
    private InterviewReportRepository reportRepository;

    @MockitoBean
    private AnswerEvaluator answerEvaluator;

    @Test
    void shouldPersistEvaluationCompleteJobFinalizeSessionAndGenerateReport() {
        String candidate = "eval-cand-1";
        SessionResponse session = sessionService.createSession(
                new CreateSessionRequest(List.of("Java"), "Backend Engineer", DifficultyLevel.EASY, 1),
                candidate
        );
        sessionService.startSession(session.id(), candidate);
        QuestionResponse question = questionService.getCurrentQuestion(session.id(), candidate);
        var answerResult = answerService.submitAnswer(
                session.id(),
                new SubmitAnswerRequest(question.id(), "String is immutable in Java for security and string pool caching.", 25, "idem-1"),
                candidate
        );

        when(answerEvaluator.evaluate(any())).thenReturn(new AnswerEvaluationResult(
                new GeminiEvaluationPayload(
                        85, 80, 90, 88, 84, 85,
                        List.of("Mentioned string pool and security"),
                        List.of("Could mention thread safety"),
                        "Strong concise response.",
                        List.of("Mention thread safety explicitly")
                ),
                "gemini:test-mock"
        ));

        EvaluationJob job = jobRepository.findByAnswerId(answerResult.response().id()).orElseThrow();
        processor.processJob(job.getId(), "test-worker");

        // Re-running processor on completed job must not re-evaluate
        processor.processJob(job.getId(), "test-worker");
        verify(answerEvaluator, times(1)).evaluate(any());

        EvaluationJob completedJob = jobRepository.findById(job.getId()).orElseThrow();
        assertThat(completedJob.getStatus()).isEqualTo(EvaluationJobStatus.COMPLETED);

        AnswerEvaluation eval = evaluationRepository.findByAnswerId(answerResult.response().id()).orElseThrow();
        assertThat(eval.getStatus()).isEqualTo(EvaluationStatus.COMPLETED);
        assertThat(eval.getOverallScore()).isEqualTo(85);

        assertThat(sessionRepository.findById(session.id()).orElseThrow().getStatus())
                .isEqualTo(SessionStatus.COMPLETED);
        assertThat(reportRepository.findBySessionId(session.id())).isPresent();
    }

    @Test
    void shouldRetryTransientFailuresWithBackoffAndFailSessionWhenPermanentErrorOccurs() {
        String candidate = "eval-cand-2";
        SessionResponse session = sessionService.createSession(
                new CreateSessionRequest(List.of("SQL"), "Backend Engineer", DifficultyLevel.MEDIUM, 1),
                candidate
        );
        sessionService.startSession(session.id(), candidate);
        QuestionResponse question = questionService.getCurrentQuestion(session.id(), candidate);
        var answerResult = answerService.submitAnswer(
                session.id(),
                new SubmitAnswerRequest(question.id(), "WHERE filters rows before grouping and HAVING filters after grouping.", 20, "idem-2"),
                candidate
        );

        EvaluationJob job = jobRepository.findByAnswerId(answerResult.response().id()).orElseThrow();

        // First attempt: transient 503
        when(answerEvaluator.evaluate(any()))
                .thenThrow(new ExternalServiceException("Gemini 503", true))
                .thenThrow(new ExternalServiceException("Invalid API key", false));

        processor.processJob(job.getId(), "test-worker");
        EvaluationJob afterRetry = jobRepository.findById(job.getId()).orElseThrow();
        assertThat(afterRetry.getStatus()).isEqualTo(EvaluationJobStatus.PENDING);
        assertThat(afterRetry.getAttempts()).isEqualTo(1);
        assertThat(afterRetry.getNextAttemptAt()).isAfter(Instant.now().minusSeconds(1));

        // Force nextAttemptAt to now for deterministic second attempt: permanent error
        afterRetry.resetForManualRetry(Instant.now().minusSeconds(1));
        jobRepository.saveAndFlush(afterRetry);

        processor.processJob(job.getId(), "test-worker");
        EvaluationJob afterPermanent = jobRepository.findById(job.getId()).orElseThrow();
        assertThat(afterPermanent.getStatus()).isEqualTo(EvaluationJobStatus.FAILED);
        assertThat(evaluationRepository.findByAnswerId(answerResult.response().id()).orElseThrow().getStatus())
                .isEqualTo(EvaluationStatus.FAILED);
        assertThat(sessionRepository.findById(session.id()).orElseThrow().getStatus())
                .isEqualTo(SessionStatus.FAILED);
    }
}
