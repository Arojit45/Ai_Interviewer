package com.getsetskilled.mockinterview.integration.gemini;

import com.getsetskilled.mockinterview.evaluation.dto.GeminiEvaluationPayload;
import com.getsetskilled.mockinterview.evaluation.service.EvaluationScoringPolicy;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;

/**
 * Deterministic local/dev fallback evaluator used only when GEMINI_API_KEY is absent
 * and mockFallbackEnabled=true. Never claims to be real Gemini AI evaluation.
 */
@Service
public class MockAnswerEvaluator implements AnswerEvaluator {

    public static final String PROVIDER_NAME = "mock-evaluator";

    private static final Set<String> STOP_WORDS = Set.of(
            "the", "and", "for", "with", "that", "this", "from", "when", "what", "how",
            "why", "are", "you", "your", "into", "about", "using", "between", "explain"
    );

    private final EvaluationScoringPolicy scoringPolicy;

    public MockAnswerEvaluator(EvaluationScoringPolicy scoringPolicy) {
        this.scoringPolicy = scoringPolicy;
    }

    @Override
    public AnswerEvaluationResult evaluate(AnswerEvaluationRequest request) {
        String transcript = request.transcript() == null ? "" : request.transcript().trim();
        if (transcript.isBlank()) {
            GeminiEvaluationPayload emptyPayload = scoringPolicy.validateAndNormalize(
                    new GeminiEvaluationPayload(
                            0, 0, 0, 5, 5, 1,
                            List.of(),
                            List.of("No spoken answer was provided in the transcript."),
                            "[Mock Evaluator - GEMINI_API_KEY not configured] The submitted transcript is empty and cannot be evaluated reliably.",
                            List.of("Provide a clear verbal explanation directly addressing the question.")
                    ));
            return new AnswerEvaluationResult(emptyPayload, PROVIDER_NAME);
        }

        String[] words = transcript.split("\\s+");
        int wordCount = words.length;

        Set<String> expectedKeywords = extractKeywords(
                request.questionText() + " " + (request.evaluationCriteria() == null ? "" : request.evaluationCriteria())
                        + " " + request.topic());
        String lowerTranscript = transcript.toLowerCase(Locale.ROOT);
        long matchedKeywords = expectedKeywords.stream()
                .filter(lowerTranscript::contains)
                .count();

        double coverage = expectedKeywords.isEmpty()
                ? 0.5
                : Math.min(1.0, (double) matchedKeywords / Math.max(3, Math.min(8, expectedKeywords.size())));

        if (wordCount < 8) {
            int lowTech = (int) Math.round(15 + coverage * 20);
            int lowDepth = 10;
            int lowRel = (int) Math.round(20 + coverage * 25);
            GeminiEvaluationPayload shortPayload = scoringPolicy.validateAndNormalize(
                    new GeminiEvaluationPayload(
                            lowTech, lowDepth, lowRel, 35, 35, 0,
                            List.of("Attempted a concise response."),
                            List.of("Answer is too brief to verify deep technical understanding."),
                            "[Mock Evaluator - GEMINI_API_KEY not configured] The transcript is very short (" + wordCount
                                    + " words), so technical depth cannot be reliably validated.",
                            List.of("Elaborate on core mechanisms, concrete examples, and tradeoffs.")
                    ));
            return new AnswerEvaluationResult(shortPayload, PROVIDER_NAME);
        }

        int technical = clamp((int) Math.round(45 + coverage * 45));
        int depth = clamp((int) Math.round(40 + Math.min(1.0, wordCount / 55.0) * 25 + coverage * 25));
        int relevance = clamp((int) Math.round(50 + coverage * 45));
        int clarity = clamp(wordCount >= 18 ? 76 : 62);
        int communication = clamp(wordCount >= 18 ? 78 : 65);

        List<String> strengths = new ArrayList<>();
        List<String> weaknesses = new ArrayList<>();
        if (matchedKeywords >= 2) {
            strengths.add("Addressed relevant concepts related to " + request.topic() + ".");
        } else {
            weaknesses.add("Missed several core terms expected for " + request.topic() + ".");
        }
        if (wordCount >= 25) {
            strengths.add("Provided sufficient detail to follow the reasoning.");
        } else {
            weaknesses.add("Could expand further on edge cases and production tradeoffs.");
        }
        if (strengths.isEmpty()) {
            strengths.add("Response remained generally on-topic.");
        }
        if (weaknesses.isEmpty()) {
            weaknesses.add("Add concrete production examples to strengthen depth.");
        }

        String feedback = String.format(
                "[Mock Evaluator - GEMINI_API_KEY not configured] Heuristic evaluation for topic '%s': "
                        + "matched %d relevant concepts across %d words. Configure GEMINI_API_KEY for full LLM evaluation.",
                request.topic(), matchedKeywords, wordCount);

        GeminiEvaluationPayload payload = scoringPolicy.validateAndNormalize(
                new GeminiEvaluationPayload(
                        technical,
                        depth,
                        relevance,
                        clarity,
                        communication,
                        0,
                        strengths,
                        weaknesses,
                        feedback,
                        List.of("Include concrete examples, complexity/tradeoff analysis, and failure handling.")
                ));
        return new AnswerEvaluationResult(payload, PROVIDER_NAME);
    }

    private Set<String> extractKeywords(String source) {
        return Arrays.stream(source.toLowerCase(Locale.ROOT).split("[^a-z0-9]+"))
                .filter(token -> token.length() >= 4 && !STOP_WORDS.contains(token))
                .collect(Collectors.toSet());
    }

    private int clamp(int value) {
        return Math.max(0, Math.min(100, value));
    }
}
