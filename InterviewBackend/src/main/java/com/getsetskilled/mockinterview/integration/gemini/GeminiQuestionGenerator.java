package com.getsetskilled.mockinterview.integration.gemini;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.getsetskilled.mockinterview.config.AppProperties;
import com.getsetskilled.mockinterview.question.entity.QuestionCategory;
import com.getsetskilled.mockinterview.question.provider.GeneratedQuestion;
import com.getsetskilled.mockinterview.question.provider.TopicNormalizer;
import com.getsetskilled.mockinterview.session.entity.DifficultyLevel;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

/**
 * Generates dynamic, role-specific interview questions in a single token-efficient batch call
 * via the Gemini Interactions API, using externalized .st templates and injection sanitization.
 */
@Service
public class GeminiQuestionGenerator {

    private static final Logger log = LoggerFactory.getLogger(GeminiQuestionGenerator.class);
    public static final String PROVIDER_NAME = "gemini-question-generator";
    private static final String SYSTEM_PROMPT_RESOURCE = "Prompt/question-gen-system-prompt.st";
    private static final String USER_PROMPT_RESOURCE = "Prompt/question-gen-user-prompt.st";

    private static final Map<String, Object> RESPONSE_SCHEMA = Map.of(
            "type", "object",
            "properties", Map.of(
                    "questions", Map.of(
                            "type", "array",
                            "items", Map.of(
                                    "type", "object",
                                    "properties", Map.of(
                                            "topic", Map.of("type", "string"),
                                            "category", Map.of("type", "string"),
                                            "questionText", Map.of("type", "string"),
                                            "evaluationCriteria", Map.of("type", "string")
                                    ),
                                    "required", List.of("topic", "category", "questionText", "evaluationCriteria")
                            )
                    )
            ),
            "required", List.of("questions")
    );

    private final RestClient geminiRestClient;
    private final ObjectMapper objectMapper;
    private final AppProperties appProperties;
    private final String systemPromptTemplate;
    private final String userPromptTemplate;

    public GeminiQuestionGenerator(
            @Qualifier("geminiRestClient") RestClient geminiRestClient,
            ObjectMapper objectMapper,
            AppProperties appProperties
    ) {
        this.geminiRestClient = geminiRestClient;
        this.objectMapper = objectMapper;
        this.appProperties = appProperties;
        this.systemPromptTemplate = PromptTemplateLoader.load(SYSTEM_PROMPT_RESOURCE);
        this.userPromptTemplate = PromptTemplateLoader.load(USER_PROMPT_RESOURCE);
    }

    public boolean isConfigured() {
        String apiKey = appProperties.gemini().apiKey();
        return apiKey != null && !apiKey.isBlank();
    }

    /**
     * Requests {@code count} tailored questions for the given topics, role, and difficulty.
     * Never throws to callers if Gemini fails; returns an empty list so curated bank fallback fills slots.
     */
    public List<GeneratedQuestion> generateDynamicQuestions(
            List<String> normalizedTopics,
            String targetRole,
            DifficultyLevel difficulty,
            int count,
            List<String> avoidSnippets
    ) {
        if (count <= 0 || !isConfigured()) {
            return List.of();
        }

        try {
            Map<String, Object> body = buildRequestBody(normalizedTopics, targetRole, difficulty, count, avoidSnippets);
            String rawResponse = geminiRestClient.post()
                    .uri("/v1beta/interactions")
                    .contentType(MediaType.APPLICATION_JSON)
                    .header("x-goog-api-key", appProperties.gemini().apiKey())
                    .body(body)
                    .retrieve()
                    .body(String.class);

            List<GeneratedQuestion> parsed = parseQuestions(rawResponse, normalizedTopics, targetRole, difficulty, count);
            log.info("Generated dynamic AI questions requested={} returned={}", count, parsed.size());
            return parsed;
        } catch (Exception ex) {
            log.warn("Dynamic AI question generation failed ({}); falling back to curated bank",
                    ex.getClass().getSimpleName());
            return List.of();
        }
    }

    Map<String, Object> buildRequestBody(
            List<String> normalizedTopics,
            String targetRole,
            DifficultyLevel difficulty,
            int count,
            List<String> avoidSnippets
    ) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("model", appProperties.gemini().model());
        body.put("system_instruction", systemPromptTemplate);
        body.put("input", buildUserPrompt(normalizedTopics, targetRole, difficulty, count, avoidSnippets));
        body.put("response_mime_type", "application/json");
        body.put("response_format", RESPONSE_SCHEMA);
        body.put("generation_config", Map.of(
                "temperature", 0.7,
                "max_output_tokens", 850
        ));
        return body;
    }

    String buildUserPrompt(
            List<String> normalizedTopics,
            String targetRole,
            DifficultyLevel difficulty,
            int count,
            List<String> avoidSnippets
    ) {
        String boundaryId = PromptSanitizer.newBoundaryId();
        String safeRole = PromptSanitizer.sanitizeInline(targetRole, 120);
        if (safeRole.isBlank()) {
            safeRole = "Software Engineer";
        }
        String safeTopics = normalizedTopics.stream()
                .map(t -> PromptSanitizer.sanitizeInline(t, 60))
                .filter(t -> !t.isBlank())
                .collect(Collectors.joining(", "));
        String safeAvoid = (avoidSnippets == null || avoidSnippets.isEmpty())
                ? "none"
                : avoidSnippets.stream()
                        .map(s -> PromptSanitizer.sanitizeInline(s, 60))
                        .filter(s -> !s.isBlank())
                        .limit(8)
                        .collect(Collectors.joining("; "));

        return PromptTemplateLoader.render(userPromptTemplate, Map.of(
                "boundaryId", boundaryId,
                "count", String.valueOf(count),
                "difficulty", difficulty.name(),
                "targetRole", safeRole,
                "topics", safeTopics,
                "avoidList", safeAvoid
        ));
    }

    List<GeneratedQuestion> parseQuestions(
            String rawResponse,
            List<String> normalizedTopics,
            String targetRole,
            DifficultyLevel difficulty,
            int limit
    ) {
        if (rawResponse == null || rawResponse.isBlank()) {
            return List.of();
        }
        try {
            JsonNode root = objectMapper.readTree(rawResponse);
            String text = GeminiInteractionsSupport.extractOutputText(root);
            if (text == null || text.isBlank()) {
                return List.of();
            }
            String cleanedJson = GeminiInteractionsSupport.stripMarkdownCodeFence(text);
            JsonNode payload = objectMapper.readTree(cleanedJson);
            JsonNode items = payload.path("questions");
            if (!items.isArray()) {
                return List.of();
            }

            List<GeneratedQuestion> results = new ArrayList<>();
            String safeRoleMeta = PromptSanitizer.sanitizeInline(targetRole, 120).replace("\"", "");
            for (int i = 0; i < items.size() && results.size() < limit; i++) {
                JsonNode item = items.get(i);
                String questionText = PromptSanitizer.sanitizeInline(item.path("questionText").asText(""), 500);
                if (questionText.length() < 12) {
                    continue;
                }
                String rawTopic = PromptSanitizer.sanitizeInline(item.path("topic").asText(""), 60);
                String resolvedTopic = resolveTopic(rawTopic, normalizedTopics, i);
                QuestionCategory category = resolveCategory(item.path("category").asText(""), resolvedTopic);
                String criteria = PromptSanitizer.sanitizeInline(item.path("evaluationCriteria").asText(""), 320);
                if (criteria.isBlank()) {
                    criteria = "Assess technical accuracy, depth, clarity, and practical trade-offs for " + resolvedTopic + ".";
                }

                String metadata = String.format(
                        "{\"source\":\"gemini-dynamic\",\"model\":\"%s\",\"targetRole\":\"%s\"}",
                        appProperties.gemini().model(),
                        safeRoleMeta
                );

                results.add(new GeneratedQuestion(
                        questionText,
                        category,
                        resolvedTopic,
                        difficulty,
                        criteria,
                        PROVIDER_NAME,
                        metadata
                ));
            }
            return results;
        } catch (JsonProcessingException ex) {
            log.warn("Failed to parse dynamic Gemini question JSON: {}", ex.getMessage());
            return List.of();
        }
    }

    private String resolveTopic(String rawTopic, List<String> normalizedTopics, int index) {
        if (!rawTopic.isBlank()) {
            String normalized = TopicNormalizer.normalize(rawTopic);
            for (String requested : normalizedTopics) {
                if (requested.equalsIgnoreCase(normalized) || requested.equalsIgnoreCase(rawTopic)) {
                    return requested;
                }
            }
        }
        return normalizedTopics.get(index % normalizedTopics.size());
    }

    private QuestionCategory resolveCategory(String rawCategory, String topic) {
        if (rawCategory != null && !rawCategory.isBlank()) {
            String upper = rawCategory.trim().toUpperCase(Locale.ROOT).replace(' ', '_');
            try {
                return QuestionCategory.valueOf(upper);
            } catch (IllegalArgumentException ignored) {
                // Fall through to topic inference
            }
        }
        if ("System Design".equalsIgnoreCase(topic)) {
            return QuestionCategory.SYSTEM_DESIGN;
        }
        if ("Behavioral".equalsIgnoreCase(topic)) {
            return QuestionCategory.BEHAVIORAL;
        }
        if ("HR".equalsIgnoreCase(topic)) {
            return QuestionCategory.HR;
        }
        return QuestionCategory.TECHNICAL;
    }
}
