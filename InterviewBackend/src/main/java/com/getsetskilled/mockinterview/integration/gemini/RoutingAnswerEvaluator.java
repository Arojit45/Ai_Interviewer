package com.getsetskilled.mockinterview.integration.gemini;

import com.getsetskilled.mockinterview.common.exception.ExternalServiceException;
import com.getsetskilled.mockinterview.config.AppProperties;
import jakarta.annotation.PostConstruct;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.annotation.Primary;
import org.springframework.stereotype.Service;

@Service
@Primary
public class RoutingAnswerEvaluator implements AnswerEvaluator {

    private static final Logger log = LoggerFactory.getLogger(RoutingAnswerEvaluator.class);

    private final AppProperties appProperties;
    private final GeminiAnswerEvaluator geminiAnswerEvaluator;
    private final MockAnswerEvaluator mockAnswerEvaluator;

    public RoutingAnswerEvaluator(
            AppProperties appProperties,
            GeminiAnswerEvaluator geminiAnswerEvaluator,
            MockAnswerEvaluator mockAnswerEvaluator
    ) {
        this.appProperties = appProperties;
        this.geminiAnswerEvaluator = geminiAnswerEvaluator;
        this.mockAnswerEvaluator = mockAnswerEvaluator;
    }

    @PostConstruct
    void logActiveEvaluator() {
        if (hasApiKey()) {
            log.info("Answer evaluation configured to use Gemini API (model={}).",
                    appProperties.gemini().model());
        } else if (appProperties.gemini().mockFallbackEnabled()) {
            log.warn("GEMINI_API_KEY is not set; using MockAnswerEvaluator for local development.");
        } else {
            log.error("GEMINI_API_KEY is not set and mockFallbackEnabled=false; evaluations will fail.");
        }
    }

    @Override
    public AnswerEvaluationResult evaluate(AnswerEvaluationRequest request) {
        if (hasApiKey()) {
            return geminiAnswerEvaluator.evaluate(request);
        }
        if (appProperties.gemini().mockFallbackEnabled()) {
            return mockAnswerEvaluator.evaluate(request);
        }
        throw new ExternalServiceException(
                "GEMINI_API_KEY is missing and mock fallback evaluator is disabled.", false);
    }

    private boolean hasApiKey() {
        String key = appProperties.gemini().apiKey();
        return key != null && !key.isBlank();
    }
}
