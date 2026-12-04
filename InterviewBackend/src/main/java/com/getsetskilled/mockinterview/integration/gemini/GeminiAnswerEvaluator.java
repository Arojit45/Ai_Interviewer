package com.getsetskilled.mockinterview.integration.gemini;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.getsetskilled.mockinterview.common.exception.ExternalServiceException;
import com.getsetskilled.mockinterview.common.observability.InterviewMetrics;
import com.getsetskilled.mockinterview.config.AppProperties;
import com.getsetskilled.mockinterview.evaluation.dto.GeminiEvaluationPayload;
import com.getsetskilled.mockinterview.evaluation.service.EvaluationScoringPolicy;
import java.time.Duration;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.Semaphore;
import java.util.concurrent.TimeUnit;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.ResourceAccessException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientResponseException;

@Service
public class GeminiAnswerEvaluator implements AnswerEvaluator {

    private static final Logger log = LoggerFactory.getLogger(GeminiAnswerEvaluator.class);
    public static final String PROVIDER_NAME = "gemini";
    private static final String SYSTEM_PROMPT_RESOURCE = "Prompt/evaluation-system-prompt.st";
    private static final String TURN_PROMPT_RESOURCE = "Prompt/evaluation-turn-prompt.st";

    private static final Map<String, Object> RESPONSE_SCHEMA = Map.of(
            "type", "object",
            "properties", Map.of(
                    "technicalAccuracy", Map.of("type", "integer"),
                    "depth", Map.of("type", "integer"),
                    "relevance", Map.of("type", "integer"),
                    "clarity", Map.of("type", "integer"),
                    "communication", Map.of("type", "integer"),
                    "overallScore", Map.of("type", "integer"),
                    "strengths", Map.of("type", "array", "items", Map.of("type", "string")),
                    "weaknesses", Map.of("type", "array", "items", Map.of("type", "string")),
                    "feedback", Map.of("type", "string"),
                    "suggestions", Map.of("type", "array", "items", Map.of("type", "string"))
            ),
            "required", List.of(
                    "technicalAccuracy",
                    "depth",
                    "relevance",
                    "clarity",
                    "communication",
                    "overallScore",
                    "strengths",
                    "weaknesses",
                    "feedback",
                    "suggestions"
            )
    );

    private final RestClient geminiRestClient;
    private final ObjectMapper objectMapper;
    private final AppProperties appProperties;
    private final EvaluationScoringPolicy scoringPolicy;
    private final InterviewMetrics metrics;
    private final Semaphore concurrencyLimiter;
    private final String systemPromptTemplate;
    private final String turnPromptTemplate;

    public GeminiAnswerEvaluator(
            @Qualifier("geminiRestClient") RestClient geminiRestClient,
            ObjectMapper objectMapper,
            AppProperties appProperties,
            EvaluationScoringPolicy scoringPolicy,
            InterviewMetrics metrics
    ) {
        this.geminiRestClient = geminiRestClient;
        this.objectMapper = objectMapper;
        this.appProperties = appProperties;
        this.scoringPolicy = scoringPolicy;
        this.metrics = metrics;
        int maxConcurrent = Math.max(1, appProperties.gemini().maxConcurrentRequests());
        this.concurrencyLimiter = new Semaphore(maxConcurrent);
        this.systemPromptTemplate = PromptTemplateLoader.load(SYSTEM_PROMPT_RESOURCE);
        this.turnPromptTemplate = PromptTemplateLoader.load(TURN_PROMPT_RESOURCE);
    }

    @Override
    public AnswerEvaluationResult evaluate(AnswerEvaluationRequest request) {
        String apiKey = appProperties.gemini().apiKey();
        if (apiKey == null || apiKey.isBlank()) {
            throw new ExternalServiceException("GEMINI_API_KEY is not configured.", false);
        }

        Instant start = Instant.now();
        boolean acquired = false;
        try {
            long waitSeconds = Math.max(1, appProperties.gemini().timeoutSeconds());
            acquired = concurrencyLimiter.tryAcquire(waitSeconds, TimeUnit.SECONDS);
            if (!acquired) {
                metrics.recordAiEvaluation(Duration.between(start, Instant.now()), false);
                throw new ExternalServiceException("Gemini concurrency limit reached; retry later.", true);
            }

            boolean hasPreviousInteraction =
                    request.previousInteractionId() != null && !request.previousInteractionId().isBlank();
            String rawResponse;
            try {
                rawResponse = invokeInteractionsApi(apiKey, request, hasPreviousInteraction);
            } catch (RestClientResponseException ex) {
                int statusCode = ex.getStatusCode().value();
                if (hasPreviousInteraction && (statusCode == 400 || statusCode == 404)) {
                    log.warn("Previous Gemini interaction unavailable status={} sessionId={}; starting fresh chat context with system_instruction",
                            statusCode, request.sessionId());
                    rawResponse = invokeInteractionsApi(apiKey, request, false);
                } else {
                    throw ex;
                }
            }

            ParsedInteraction parsed = parseAndValidateResponse(rawResponse);
            metrics.recordAiEvaluation(Duration.between(start, Instant.now()), true);
            String model = appProperties.gemini().model();
            log.info("Gemini evaluation succeeded sessionId={} questionId={} chatMode={} interactionIdReceived={}",
                    request.sessionId(),
                    request.questionId(),
                    hasPreviousInteraction ? "previous_interaction_id" : "initial_system_instruction",
                    parsed.interactionId() != null && !parsed.interactionId().isBlank());
            return new AnswerEvaluationResult(parsed.payload(), PROVIDER_NAME + ":" + model, parsed.interactionId());
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            metrics.recordAiEvaluation(Duration.between(start, Instant.now()), false);
            throw new ExternalServiceException("Interrupted while waiting for Gemini evaluation slot.", true, ex);
        } catch (RestClientResponseException ex) {
            metrics.recordAiEvaluation(Duration.between(start, Instant.now()), false);
            int statusCode = ex.getStatusCode().value();
            boolean retryable = statusCode == 429 || statusCode >= 500;
            log.warn("Gemini HTTP error status={} sessionId={} questionId={} retryable={}",
                    statusCode, request.sessionId(), request.questionId(), retryable);
            throw new ExternalServiceException(
                    "Gemini API returned HTTP status " + statusCode, retryable, ex);
        } catch (ResourceAccessException ex) {
            metrics.recordAiEvaluation(Duration.between(start, Instant.now()), false);
            log.warn("Gemini request timeout or I/O failure sessionId={} questionId={}",
                    request.sessionId(), request.questionId());
            throw new ExternalServiceException("Gemini API request timed out or failed I/O", true, ex);
        } catch (ExternalServiceException ex) {
            metrics.recordAiEvaluation(Duration.between(start, Instant.now()), false);
            throw ex;
        } finally {
            if (acquired) {
                concurrencyLimiter.release();
            }
        }
    }

    private String invokeInteractionsApi(
            String apiKey,
            AnswerEvaluationRequest request,
            boolean usePreviousInteraction
    ) {
        Map<String, Object> body = buildInteractionRequestBody(request, usePreviousInteraction);
        return geminiRestClient.post()
                .uri("/v1beta/interactions")
                .contentType(MediaType.APPLICATION_JSON)
                .header("x-goog-api-key", apiKey)
                .body(body)
                .retrieve()
                .body(String.class);
    }

    ParsedInteraction parseAndValidateResponse(String rawResponse) {
        if (rawResponse == null || rawResponse.isBlank()) {
            throw new ExternalServiceException("Gemini returned an empty response body.", false);
        }
        try {
            JsonNode root = objectMapper.readTree(rawResponse);
            String interactionId = root.path("id").asText(null);
            if (interactionId != null && interactionId.isBlank()) {
                interactionId = null;
            }

            String text = GeminiInteractionsSupport.extractOutputText(root);
            if (text == null || text.isBlank()) {
                throw new ExternalServiceException("Gemini response contained no output text.", false);
            }

            String cleanedJson = GeminiInteractionsSupport.stripMarkdownCodeFence(text);
            GeminiEvaluationPayload rawPayload =
                    objectMapper.readValue(cleanedJson, GeminiEvaluationPayload.class);
            return new ParsedInteraction(scoringPolicy.validateAndNormalize(rawPayload), interactionId);
        } catch (JsonProcessingException ex) {
            throw new ExternalServiceException("Gemini returned malformed evaluation JSON.", false, ex);
        }
    }

    Map<String, Object> buildInteractionRequestBody(
            AnswerEvaluationRequest request,
            boolean usePreviousInteraction
    ) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("model", appProperties.gemini().model());

        if (usePreviousInteraction && request.previousInteractionId() != null
                && !request.previousInteractionId().isBlank()) {
            body.put("previous_interaction_id", request.previousInteractionId());
        } else {
            body.put("system_instruction", buildSystemInstruction());
        }

        body.put("input", buildTurnInput(request));
        body.put("response_mime_type", "application/json");
        body.put("response_format", RESPONSE_SCHEMA);
        body.put("generation_config", Map.of("temperature", 0.2));
        return body;
    }

    String buildSystemInstruction() {
        var weights = appProperties.evaluation().weights();
        return PromptTemplateLoader.render(systemPromptTemplate, Map.of(
                "technicalAccuracyWeight", String.format(Locale.ROOT, "%.0f", weights.technicalAccuracy() * 100),
                "depthWeight", String.format(Locale.ROOT, "%.0f", weights.depth() * 100),
                "relevanceWeight", String.format(Locale.ROOT, "%.0f", weights.relevance() * 100),
                "clarityWeight", String.format(Locale.ROOT, "%.0f", weights.clarity() * 100),
                "communicationWeight", String.format(Locale.ROOT, "%.0f", weights.communication() * 100)
        ));
    }

    String buildTurnInput(AnswerEvaluationRequest request) {
        String boundaryId = PromptSanitizer.newBoundaryId();
        String safeRole = PromptSanitizer.sanitizeInline(request.targetRole(), 120);
        String safeTopic = PromptSanitizer.sanitizeInline(request.topic(), 60);
        String safeQuestion = PromptSanitizer.sanitizeInline(request.questionText(), 600);
        String safeCriteria = request.evaluationCriteria() == null
                ? "Assess accuracy, depth, and clarity."
                : PromptSanitizer.sanitizeInline(request.evaluationCriteria(), 400);
        String safeTranscript = PromptSanitizer.sanitizeTranscript(
                request.transcript(),
                Math.max(1000, appProperties.requestLimits().maxTranscriptLength())
        );
        String difficulty = request.difficulty() == null ? "" : request.difficulty().name();

        return PromptTemplateLoader.render(turnPromptTemplate, Map.of(
                "boundaryId", boundaryId,
                "targetRole", safeRole,
                "topic", safeTopic,
                "difficulty", difficulty,
                "questionText", safeQuestion,
                "evaluationCriteria", safeCriteria,
                "transcript", safeTranscript
        ));
    }

    record ParsedInteraction(GeminiEvaluationPayload payload, String interactionId) {}
}
