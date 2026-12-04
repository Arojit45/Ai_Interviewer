package com.getsetskilled.mockinterview.evaluation;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

import com.getsetskilled.mockinterview.answer.dto.SubmitAnswerRequest;
import com.getsetskilled.mockinterview.answer.service.InterviewAnswerService;
import com.getsetskilled.mockinterview.evaluation.dto.GeminiEvaluationPayload;
import com.getsetskilled.mockinterview.integration.gemini.AnswerEvaluationResult;
import com.getsetskilled.mockinterview.integration.gemini.AnswerEvaluator;
import com.getsetskilled.mockinterview.question.dto.QuestionResponse;
import com.getsetskilled.mockinterview.question.service.InterviewQuestionService;
import com.getsetskilled.mockinterview.report.repository.InterviewReportRepository;
import com.getsetskilled.mockinterview.session.dto.CreateSessionRequest;
import com.getsetskilled.mockinterview.session.dto.SessionResponse;
import com.getsetskilled.mockinterview.session.entity.DifficultyLevel;
import com.getsetskilled.mockinterview.session.entity.SessionStatus;
import com.getsetskilled.mockinterview.session.service.InterviewSessionService;
import java.time.Duration;
import java.util.List;
import org.awaitility.Awaitility;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

@SpringBootTest(properties = {
        "app.evaluation.worker.enabled=true",
        "app.evaluation.worker.poll-interval-ms=200"
})
@ActiveProfiles("test")
class DatabaseEvaluationJobWorkerTest {

    @Autowired
    private InterviewSessionService sessionService;

    @Autowired
    private InterviewQuestionService questionService;

    @Autowired
    private InterviewAnswerService answerService;

    @Autowired
    private InterviewReportRepository reportRepository;

    @MockitoBean
    private AnswerEvaluator answerEvaluator;

    @Test
    void scheduledWorkerShouldPollProcessAndCompleteSessionAsynchronously() {
        when(answerEvaluator.evaluate(any())).thenReturn(new AnswerEvaluationResult(
                new GeminiEvaluationPayload(
                        90, 85, 92, 88, 86, 88,
                        List.of("Accurate technical explanation"),
                        List.of(),
                        "Well-explained answer.",
                        List.of("Mention edge cases")
                ),
                "gemini:test"
        ));

        String candidate = "worker-cand";
        SessionResponse session = sessionService.createSession(
                new CreateSessionRequest(List.of("Java"), "Backend Engineer", DifficultyLevel.MEDIUM, 1),
                candidate
        );
        sessionService.startSession(session.id(), candidate);
        QuestionResponse question = questionService.getCurrentQuestion(session.id(), candidate);

        answerService.submitAnswer(
                session.id(),
                new SubmitAnswerRequest(question.id(), "ConcurrentHashMap uses CAS and bin synchronization.", 25, "worker-idem-1"),
                candidate
        );

        Awaitility.await()
                .atMost(Duration.ofSeconds(10))
                .untilAsserted(() -> {
                    SessionResponse updated = sessionService.getSession(session.id(), candidate);
                    assertThat(updated.status()).isEqualTo(SessionStatus.COMPLETED);
                    assertThat(reportRepository.findBySessionId(session.id())).isPresent();
                });
    }
}
