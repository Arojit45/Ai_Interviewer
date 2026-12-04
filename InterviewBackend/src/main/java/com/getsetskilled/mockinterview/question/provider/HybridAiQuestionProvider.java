package com.getsetskilled.mockinterview.question.provider;

import com.getsetskilled.mockinterview.common.exception.ValidationException;
import com.getsetskilled.mockinterview.config.AppProperties;
import com.getsetskilled.mockinterview.integration.gemini.GeminiQuestionGenerator;
import com.getsetskilled.mockinterview.question.entity.QuestionCategory;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Primary;
import org.springframework.stereotype.Component;

/**
 * Primary question provider combining:
 * 1. A warm, realistic interviewer greeting + self-introduction opening question (0 tokens).
 * 2. Curated high-signal common interview questions per selected topic (0 tokens).
 * 3. Dynamically AI-generated role- and difficulty-specific questions in a single compact batch call.
 */
@Primary
@Component
@ConditionalOnProperty(
        prefix = "app.question-provider.margdarshak",
        name = "enabled",
        havingValue = "false",
        matchIfMissing = true
)
public class HybridAiQuestionProvider implements QuestionProvider {

    public static final String PROVIDER_NAME = "hybrid-ai-question-provider";

    private final MockQuestionProvider curatedBankProvider;
    private final GeminiQuestionGenerator geminiQuestionGenerator;
    private final AppProperties appProperties;

    public HybridAiQuestionProvider(
            MockQuestionProvider curatedBankProvider,
            GeminiQuestionGenerator geminiQuestionGenerator,
            AppProperties appProperties
    ) {
        this.curatedBankProvider = curatedBankProvider;
        this.geminiQuestionGenerator = geminiQuestionGenerator;
        this.appProperties = appProperties;
    }

    @Override
    public String getProviderName() {
        return PROVIDER_NAME;
    }

    @Override
    public List<GeneratedQuestion> generateQuestions(QuestionGenerationRequest request) {
        if (request.topics() == null || request.topics().isEmpty()) {
            throw new ValidationException("At least one topic must be selected.");
        }
        if (request.questionCount() <= 0) {
            throw new ValidationException("Question count must be greater than zero.");
        }

        List<String> normalizedTopics = request.topics().stream()
                .map(TopicNormalizer::normalize)
                .filter(t -> !t.isBlank())
                .distinct()
                .toList();

        if (normalizedTopics.isEmpty()) {
            throw new ValidationException("Selected topics cannot be blank.");
        }

        List<GeneratedQuestion> result = new ArrayList<>(request.questionCount());
        Set<String> seenNormalized = new LinkedHashSet<>();

        // Slot 1: Always start with a natural interviewer greeting & self-introduction
        GeneratedQuestion intro = curatedBankProvider.createIntroQuestion(
                normalizedTopics,
                request.targetRole(),
                request.difficulty()
        );
        result.add(intro);
        seenNormalized.add(normalizeKey(intro.questionText()));

        int remaining = request.questionCount() - 1;
        if (remaining <= 0) {
            return result;
        }

        boolean aiActive = geminiQuestionGenerator.isConfigured();
        // Balance token efficiency with dynamic variety:
        // When AI is active: pick half curated common questions (0 tokens) and half dynamic AI questions (at least 1).
        // When AI is unconfigured (e.g., offline tests): fill all remaining slots from curated bank.
        int curatedTarget = aiActive ? Math.max(0, remaining / 2) : remaining;
        int aiTarget = aiActive ? (remaining - curatedTarget) : 0;

        Set<String> usedRawCurated = new LinkedHashSet<>();
        usedRawCurated.add(intro.questionText());

        List<GeneratedQuestion> curated = curatedBankProvider.generateCuratedQuestions(
                normalizedTopics,
                request.targetRole(),
                request.difficulty(),
                curatedTarget,
                usedRawCurated
        );
        for (GeneratedQuestion q : curated) {
            seenNormalized.add(normalizeKey(q.questionText()));
        }

        List<GeneratedQuestion> aiGenerated = List.of();
        if (aiTarget > 0) {
            List<String> avoidSnippets = curated.stream()
                    .map(q -> q.questionText().length() > 60 ? q.questionText().substring(0, 60) : q.questionText())
                    .toList();
            List<GeneratedQuestion> rawAi = geminiQuestionGenerator.generateDynamicQuestions(
                    normalizedTopics,
                    request.targetRole(),
                    request.difficulty(),
                    aiTarget,
                    avoidSnippets
            );
            List<GeneratedQuestion> uniqueAi = new ArrayList<>();
            for (GeneratedQuestion q : rawAi) {
                if (seenNormalized.add(normalizeKey(q.questionText()))) {
                    uniqueAi.add(q);
                }
            }
            aiGenerated = uniqueAi;
        }

        List<GeneratedQuestion> combinedMiddle = interleave(curated, aiGenerated);

        // Top up from curated bank if AI returned fewer questions (or was unavailable with fallback enabled)
        int missing = remaining - combinedMiddle.size();
        if (missing > 0 && appProperties.gemini().mockFallbackEnabled()) {
            List<GeneratedQuestion> fallback = curatedBankProvider.generateCuratedQuestions(
                    normalizedTopics,
                    request.targetRole(),
                    request.difficulty(),
                    missing,
                    usedRawCurated
            );
            for (GeneratedQuestion q : fallback) {
                if (combinedMiddle.size() >= remaining) {
                    break;
                }
                if (seenNormalized.add(normalizeKey(q.questionText()))) {
                    combinedMiddle.add(q);
                }
            }
        }

        // Order technical/system-design before closing behavioral/HR questions to mirror real interviews
        List<GeneratedQuestion> core = new ArrayList<>();
        List<GeneratedQuestion> closing = new ArrayList<>();
        for (GeneratedQuestion q : combinedMiddle) {
            if (q.category() == QuestionCategory.BEHAVIORAL || q.category() == QuestionCategory.HR) {
                closing.add(q);
            } else {
                core.add(q);
            }
        }
        result.addAll(core);
        result.addAll(closing);
        return result;
    }

    private List<GeneratedQuestion> interleave(
            List<GeneratedQuestion> first,
            List<GeneratedQuestion> second
    ) {
        List<GeneratedQuestion> merged = new ArrayList<>(first.size() + second.size());
        int max = Math.max(first.size(), second.size());
        for (int i = 0; i < max; i++) {
            if (i < first.size()) {
                merged.add(first.get(i));
            }
            if (i < second.size()) {
                merged.add(second.get(i));
            }
        }
        return merged;
    }

    private String normalizeKey(String text) {
        return text == null ? "" : text.trim().toLowerCase(Locale.ROOT).replaceAll("\\s+", " ");
    }
}
