package com.getsetskilled.mockinterview.repository;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.getsetskilled.mockinterview.answer.entity.InterviewAnswer;
import com.getsetskilled.mockinterview.answer.repository.InterviewAnswerRepository;
import com.getsetskilled.mockinterview.evaluation.entity.EvaluationJob;
import com.getsetskilled.mockinterview.evaluation.entity.EvaluationJobStatus;
import com.getsetskilled.mockinterview.evaluation.repository.EvaluationJobRepository;
import com.getsetskilled.mockinterview.question.entity.InterviewQuestion;
import com.getsetskilled.mockinterview.question.entity.QuestionCategory;
import com.getsetskilled.mockinterview.question.repository.InterviewQuestionRepository;
import com.getsetskilled.mockinterview.session.entity.DifficultyLevel;
import com.getsetskilled.mockinterview.session.entity.InterviewSession;
import com.getsetskilled.mockinterview.session.repository.InterviewSessionRepository;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.PageRequest;
import org.springframework.test.context.ActiveProfiles;

@DataJpaTest
@ActiveProfiles("test")
class RepositoryIntegrationTest {

    @Autowired
    private InterviewSessionRepository sessionRepository;

    @Autowired
    private InterviewQuestionRepository questionRepository;

    @Autowired
    private InterviewAnswerRepository answerRepository;

    @Autowired
    private EvaluationJobRepository jobRepository;

    @Test
    void shouldEnforceUniqueConstraintsAndRecoverStaleEvaluationJobs() {
        InterviewSession session = sessionRepository.saveAndFlush(new InterviewSession(
                UUID.randomUUID(), "repo-cand", List.of("Java"), "Developer", DifficultyLevel.EASY, 1));

        InterviewQuestion question = questionRepository.saveAndFlush(new InterviewQuestion(
                UUID.randomUUID(),
                session.getId(),
                "Explain immutability in Java.",
                QuestionCategory.TECHNICAL,
                "Java",
                DifficultyLevel.EASY,
                1,
                "Check final class and defensive copies",
                "mock",
                "{}"
        ));

        InterviewAnswer answer = answerRepository.saveAndFlush(InterviewAnswer.submitted(
                UUID.randomUUID(), session.getId(), question.getId(), "Strings are immutable", 15, Instant.now(), "repo-idem-1"));

        // Duplicate answer for same question must fail DB unique constraint
        assertThatThrownBy(() -> answerRepository.saveAndFlush(InterviewAnswer.submitted(
                UUID.randomUUID(), session.getId(), question.getId(), "Duplicate", 15, Instant.now(), "repo-idem-2")))
                .isInstanceOf(DataIntegrityViolationException.class);

        EvaluationJob job = new EvaluationJob(
                UUID.randomUUID(), session.getId(), answer.getId(), 3, Instant.now().minusSeconds(5));
        job.markProcessing("crashed-worker", Instant.now().minusSeconds(300));
        jobRepository.saveAndFlush(job);

        int recovered = jobRepository.recoverStaleProcessingJobs(
                EvaluationJobStatus.PROCESSING,
                EvaluationJobStatus.PENDING,
                Instant.now().minusSeconds(60),
                Instant.now()
        );
        assertThat(recovered).isEqualTo(1);

        List<EvaluationJob> dueJobs = jobRepository.findDueJobs(
                EvaluationJobStatus.PENDING, Instant.now().plusSeconds(1), PageRequest.of(0, 10));
        assertThat(dueJobs).hasSize(1);
    }
}
