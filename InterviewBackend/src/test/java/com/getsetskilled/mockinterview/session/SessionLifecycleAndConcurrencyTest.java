package com.getsetskilled.mockinterview.session;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.getsetskilled.mockinterview.answer.dto.SubmitAnswerRequest;
import com.getsetskilled.mockinterview.answer.entity.AnswerStatus;
import com.getsetskilled.mockinterview.answer.repository.InterviewAnswerRepository;
import com.getsetskilled.mockinterview.answer.service.InterviewAnswerService;
import com.getsetskilled.mockinterview.common.exception.ConflictException;
import com.getsetskilled.mockinterview.common.exception.ForbiddenSessionAccessException;
import com.getsetskilled.mockinterview.common.exception.InvalidStateTransitionException;
import com.getsetskilled.mockinterview.evaluation.repository.EvaluationJobRepository;
import com.getsetskilled.mockinterview.question.dto.QuestionResponse;
import com.getsetskilled.mockinterview.question.service.InterviewQuestionService;
import com.getsetskilled.mockinterview.report.repository.InterviewReportRepository;
import com.getsetskilled.mockinterview.session.dto.CreateSessionRequest;
import com.getsetskilled.mockinterview.session.dto.SessionResponse;
import com.getsetskilled.mockinterview.session.entity.DifficultyLevel;
import com.getsetskilled.mockinterview.session.entity.SessionStatus;
import com.getsetskilled.mockinterview.session.service.InterviewSessionService;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.domain.PageRequest;
import org.springframework.test.context.ActiveProfiles;

@SpringBootTest
@ActiveProfiles("test")
class SessionLifecycleAndConcurrencyTest {

    @Autowired
    private InterviewSessionService sessionService;

    @Autowired
    private InterviewQuestionService questionService;

    @Autowired
    private InterviewAnswerService answerService;

    @Autowired
    private InterviewAnswerRepository answerRepository;

    @Autowired
    private EvaluationJobRepository jobRepository;

    @Autowired
    private InterviewReportRepository reportRepository;

    @Test
    void shouldEnforceLifecycleRulesDuplicateProtectionAndSkipping() {
        String candidate = "cand-lifecycle";
        SessionResponse created = sessionService.createSession(
                new CreateSessionRequest(List.of("Java", "React"), "Fullstack Engineer", DifficultyLevel.MEDIUM, 2),
                candidate
        );
        assertThat(created.status()).isEqualTo(SessionStatus.CREATED);

        // Cannot submit answer before start
        List<QuestionResponse> questions = questionService.listQuestions(created.id(), candidate, PageRequest.of(0, 10)).getContent();
        assertThat(questions).hasSize(2);
        assertThatThrownBy(() -> answerService.submitAnswer(
                created.id(),
                new SubmitAnswerRequest(questions.get(0).id(), "Answer before start", 10, "k1"),
                candidate
        )).isInstanceOf(InvalidStateTransitionException.class);

        // Start session
        SessionResponse started = sessionService.startSession(created.id(), candidate);
        assertThat(started.status()).isEqualTo(SessionStatus.IN_PROGRESS);

        // Cannot start twice
        assertThatThrownBy(() -> sessionService.startSession(created.id(), candidate))
                .isInstanceOf(InvalidStateTransitionException.class);

        // Cannot answer question 2 out of order
        assertThatThrownBy(() -> answerService.submitAnswer(
                created.id(),
                new SubmitAnswerRequest(questions.get(1).id(), "Out of order answer", 15, "k-ooo"),
                candidate
        )).isInstanceOf(InvalidStateTransitionException.class);

        // Skip question 1
        var skipResult = questionService.skipQuestion(created.id(), questions.get(0).id(), candidate);
        assertThat(skipResult.remainingQuestions()).isEqualTo(1);
        assertThat(skipResult.sessionStatus()).isEqualTo(SessionStatus.IN_PROGRESS);

        // Cannot re-answer skipped question
        assertThatThrownBy(() -> answerService.submitAnswer(
                created.id(),
                new SubmitAnswerRequest(questions.get(0).id(), "Late answer", 15, "k-late"),
                candidate
        )).isInstanceOf(ConflictException.class);

        // Submit question 2
        var firstSubmit = answerService.submitAnswer(
                created.id(),
                new SubmitAnswerRequest(questions.get(1).id(), "React uses virtual DOM reconciliation and keys.", 30, "k-q2"),
                candidate
        );
        assertThat(firstSubmit.created()).isTrue();
        assertThat(jobRepository.findByAnswerId(firstSubmit.response().id())).isPresent();

        // Idempotent duplicate submission returns existing answer without creating another job
        var replay = answerService.submitAnswer(
                created.id(),
                new SubmitAnswerRequest(questions.get(1).id(), "React uses virtual DOM reconciliation and keys.", 30, "k-q2"),
                candidate
        );
        assertThat(replay.created()).isFalse();
        assertThat(replay.response().id()).isEqualTo(firstSubmit.response().id());
        assertThat(answerRepository.countBySessionId(created.id())).isEqualTo(2);
        assertThat(answerRepository.countBySessionIdAndStatus(created.id(), AnswerStatus.SKIPPED)).isEqualTo(1);

        // Idempotency key reused for a different question is rejected
        assertThatThrownBy(() -> answerService.submitAnswer(
                created.id(),
                new SubmitAnswerRequest(questions.get(0).id(), "Mismatch", 10, "k-q2"),
                candidate
        )).isInstanceOf(ConflictException.class);

        // Session transitioned to EVALUATION_PENDING after final question
        assertThat(sessionService.getSession(created.id(), candidate).status())
                .isEqualTo(SessionStatus.EVALUATION_PENDING);
    }

    @Test
    void shouldCompleteImmediatelyAndGenerateReportWhenAllQuestionsSkipped() {
        String candidate = "cand-skip-all";
        SessionResponse created = sessionService.createSession(
                new CreateSessionRequest(List.of("HR"), "Engineer", DifficultyLevel.EASY, 1),
                candidate
        );
        sessionService.startSession(created.id(), candidate);
        QuestionResponse current = questionService.getCurrentQuestion(created.id(), candidate);

        var skipped = questionService.skipQuestion(created.id(), current.id(), candidate);
        assertThat(skipped.sessionStatus()).isEqualTo(SessionStatus.COMPLETED);
        assertThat(reportRepository.findBySessionId(created.id())).isPresent();

        // Completed session cannot be cancelled or accept answers
        assertThatThrownBy(() -> sessionService.cancelSession(created.id(), candidate))
                .isInstanceOf(InvalidStateTransitionException.class);
    }

    @Test
    void shouldPreventCancelledSessionFromResumingAndBlockOtherCandidates() {
        String owner = "cand-owner";
        String intruder = "cand-intruder";
        SessionResponse created = sessionService.createSession(
                new CreateSessionRequest(List.of("Java"), "Backend", DifficultyLevel.EASY, 1),
                owner
        );

        assertThatThrownBy(() -> sessionService.getSession(created.id(), intruder))
                .isInstanceOf(ForbiddenSessionAccessException.class);

        SessionResponse cancelled = sessionService.cancelSession(created.id(), owner);
        assertThat(cancelled.status()).isEqualTo(SessionStatus.CANCELLED);

        assertThatThrownBy(() -> sessionService.startSession(created.id(), owner))
                .isInstanceOf(InvalidStateTransitionException.class);
    }

    @Test
    void shouldAllowOnlyOneWinnerUnderConcurrentAnswerSubmissionsForSameQuestion() throws Exception {
        String candidate = "cand-concurrent";
        SessionResponse created = sessionService.createSession(
                new CreateSessionRequest(List.of("Java"), "Backend", DifficultyLevel.EASY, 1),
                candidate
        );
        sessionService.startSession(created.id(), candidate);
        QuestionResponse current = questionService.getCurrentQuestion(created.id(), candidate);

        ExecutorService pool = Executors.newFixedThreadPool(2);
        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch go = new CountDownLatch(1);

        List<Callable<Boolean>> tasks = new ArrayList<>();
        for (int i = 0; i < 2; i++) {
            final String idemKey = "concurrent-key-" + i + "-" + UUID.randomUUID();
            tasks.add(() -> {
                ready.countDown();
                go.await(5, TimeUnit.SECONDS);
                try {
                    answerService.submitAnswer(
                            created.id(),
                            new SubmitAnswerRequest(current.id(), "Concurrent transcript submission", 22, idemKey),
                            candidate
                    );
                    return true;
                } catch (Exception ex) {
                    return false;
                }
            });
        }

        Future<Boolean> f1 = pool.submit(tasks.get(0));
        Future<Boolean> f2 = pool.submit(tasks.get(1));
        assertThat(ready.await(5, TimeUnit.SECONDS)).isTrue();
        go.countDown();

        boolean r1 = f1.get(10, TimeUnit.SECONDS);
        boolean r2 = f2.get(10, TimeUnit.SECONDS);
        pool.shutdownNow();

        assertThat(r1 ^ r2).isTrue();
        assertThat(answerRepository.countBySessionId(created.id())).isEqualTo(1);
    }
}
