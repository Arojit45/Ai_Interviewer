package com.getsetskilled.mockinterview.question;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.getsetskilled.mockinterview.common.exception.ValidationException;
import com.getsetskilled.mockinterview.question.provider.GeneratedQuestion;
import com.getsetskilled.mockinterview.question.provider.MockQuestionProvider;
import com.getsetskilled.mockinterview.question.provider.QuestionGenerationRequest;
import com.getsetskilled.mockinterview.session.entity.DifficultyLevel;
import java.util.List;
import org.junit.jupiter.api.Test;

class MockQuestionProviderTest {

    private final MockQuestionProvider provider = new MockQuestionProvider();

    @Test
    void shouldSupportAllRequiredTopics() {
        assertThat(provider.getSupportedTopics()).containsExactlyInAnyOrder(
                "Java",
                "Spring Boot",
                "React",
                "JavaScript",
                "SQL",
                "Data Structures and Algorithms",
                "System Design",
                "Behavioral",
                "HR"
        );
    }

    @Test
    void shouldGenerateRequestedCountAcrossMultipleTopicsWithoutDuplicates() {
        List<GeneratedQuestion> questions = provider.generateQuestions(
                new QuestionGenerationRequest(
                        List.of("java", "spring boot", "dsa", "system design"),
                        "Senior Backend Engineer",
                        DifficultyLevel.MEDIUM,
                        8
                )
        );

        assertThat(questions).hasSize(8);
        assertThat(questions.get(0).questionText()).containsIgnoringCase("introduce yourself");
        assertThat(questions).extracting(GeneratedQuestion::questionText).doesNotHaveDuplicates();
        assertThat(questions).extracting(GeneratedQuestion::topic)
                .contains("Java", "Spring Boot", "Data Structures and Algorithms", "System Design");
        assertThat(questions).allSatisfy(q -> {
            assertThat(q.questionText()).isNotBlank();
            assertThat(q.evaluationCriteria()).isNotBlank();
            assertThat(q.providerName()).isEqualTo(MockQuestionProvider.PROVIDER_NAME);
        });
    }

    @Test
    void shouldRejectEmptyTopicsOrNonPositiveCount() {
        assertThatThrownBy(() -> provider.generateQuestions(
                new QuestionGenerationRequest(List.of(), "Developer", DifficultyLevel.EASY, 5)))
                .isInstanceOf(ValidationException.class);

        assertThatThrownBy(() -> provider.generateQuestions(
                new QuestionGenerationRequest(List.of("Java"), "Developer", DifficultyLevel.EASY, 0)))
                .isInstanceOf(ValidationException.class);
    }
}
