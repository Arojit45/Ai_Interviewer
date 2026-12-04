package com.getsetskilled.mockinterview.question;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.getsetskilled.mockinterview.config.AppProperties;
import com.getsetskilled.mockinterview.integration.gemini.GeminiQuestionGenerator;
import com.getsetskilled.mockinterview.question.entity.QuestionCategory;
import com.getsetskilled.mockinterview.question.provider.GeneratedQuestion;
import com.getsetskilled.mockinterview.question.provider.HybridAiQuestionProvider;
import com.getsetskilled.mockinterview.question.provider.MockQuestionProvider;
import com.getsetskilled.mockinterview.question.provider.QuestionGenerationRequest;
import com.getsetskilled.mockinterview.session.entity.DifficultyLevel;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class HybridAiQuestionProviderTest {

    private MockQuestionProvider curatedBank;
    private GeminiQuestionGenerator geminiGenerator;
    private HybridAiQuestionProvider provider;

    @BeforeEach
    void setUp() {
        this.curatedBank = new MockQuestionProvider();
        this.geminiGenerator = mock(GeminiQuestionGenerator.class);
        AppProperties properties = new AppProperties(
                new AppProperties.Security("X-Candidate-Id", false, "demo", null),
                new AppProperties.Cors(List.of("http://localhost:5173")),
                new AppProperties.RateLimit(false, 120),
                new AppProperties.RequestLimits(15000),
                new AppProperties.Gemini("fake-key", "gemini-3.5-flash-lite", "https://generativelanguage.googleapis.com", 5, true, 2),
                new AppProperties.QuestionProviderProperties(new AppProperties.QuestionProviderProperties.Margdarshak(false, "", "", 5)),
                new AppProperties.Evaluation(
                        new AppProperties.Evaluation.Weights(0.30, 0.20, 0.20, 0.15, 0.15),
                        new AppProperties.Evaluation.Worker(false, 2, 1000, 5, 3, 5, 60, 120)
                )
        );
        this.provider = new HybridAiQuestionProvider(curatedBank, geminiGenerator, properties);
    }

    @Test
    void shouldStartWithIntroThenCombineCuratedCommonAndDynamicAiQuestions() {
        when(geminiGenerator.isConfigured()).thenReturn(true);
        when(geminiGenerator.generateDynamicQuestions(anyList(), anyString(), eq(DifficultyLevel.MEDIUM), eq(2), anyList()))
                .thenReturn(List.of(
                        new GeneratedQuestion(
                                "How would you trace slow connection acquisition in HikariCP under burst traffic?",
                                QuestionCategory.TECHNICAL,
                                "Spring Boot",
                                DifficultyLevel.MEDIUM,
                                "Pool sizing, leak detection threshold, and DB lock checks.",
                                GeminiQuestionGenerator.PROVIDER_NAME,
                                "{}"
                        ),
                        new GeneratedQuestion(
                                "When would you choose ReentrantLock over synchronized in high-contention Java code?",
                                QuestionCategory.TECHNICAL,
                                "Java",
                                DifficultyLevel.MEDIUM,
                                "TryLock timeouts, fairness policy, interruptibility, and multiple conditions.",
                                GeminiQuestionGenerator.PROVIDER_NAME,
                                "{}"
                        )
                ));

        List<GeneratedQuestion> questions = provider.generateQuestions(
                new QuestionGenerationRequest(
                        List.of("Java", "Spring Boot"),
                        "Senior Java Engineer",
                        DifficultyLevel.MEDIUM,
                        5
                )
        );

        assertThat(questions).hasSize(5);
        assertThat(questions.get(0).questionText()).containsIgnoringCase("introduce yourself");
        assertThat(questions.get(0).providerName()).isEqualTo(MockQuestionProvider.PROVIDER_NAME);
        assertThat(questions).extracting(GeneratedQuestion::questionText).doesNotHaveDuplicates();
        assertThat(questions)
                .filteredOn(q -> GeminiQuestionGenerator.PROVIDER_NAME.equals(q.providerName()))
                .hasSize(2);
        assertThat(questions)
                .filteredOn(q -> MockQuestionProvider.PROVIDER_NAME.equals(q.providerName()))
                .hasSize(3); // 1 intro + 2 curated common
    }

    @Test
    void shouldFillAllRemainingSlotsFromCuratedBankWhenAiIsNotConfigured() {
        when(geminiGenerator.isConfigured()).thenReturn(false);

        List<GeneratedQuestion> questions = provider.generateQuestions(
                new QuestionGenerationRequest(
                        List.of("Java", "SQL"),
                        "Backend Engineer",
                        DifficultyLevel.EASY,
                        4
                )
        );

        assertThat(questions).hasSize(4);
        assertThat(questions.get(0).questionText()).containsIgnoringCase("introduce yourself");
        assertThat(questions).extracting(GeneratedQuestion::questionText).doesNotHaveDuplicates();
        verify(geminiGenerator, never()).generateDynamicQuestions(anyList(), anyString(), eq(DifficultyLevel.EASY), anyInt(), anyList());
    }
}
