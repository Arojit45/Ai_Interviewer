package com.getsetskilled.mockinterview.question.provider;

import com.getsetskilled.mockinterview.common.exception.ExternalServiceException;
import com.getsetskilled.mockinterview.config.AppProperties;
import java.util.List;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

/**
 * Placeholder adapter for MargdarshakAI question generation.
 *
 * <p>No official public API documentation exists for MargdarshakAI external question generation,
 * so this adapter is disabled by default and never calls undocumented/private endpoints.
 * If an authorized API specification is configured in the future, implement the documented
 * HTTP contract here without modifying session business logic.
 */
@Component
@ConditionalOnProperty(prefix = "app.question-provider.margdarshak", name = "enabled", havingValue = "true")
public class MargdarshakQuestionProvider implements QuestionProvider {

    private final AppProperties appProperties;

    public MargdarshakQuestionProvider(AppProperties appProperties) {
        this.appProperties = appProperties;
    }

    @Override
    public String getProviderName() {
        return "margdarshak-ai";
    }

    @Override
    public List<GeneratedQuestion> generateQuestions(QuestionGenerationRequest request) {
        var config = appProperties.questionProvider().margdarshak();
        if (config.baseUrl() == null || config.baseUrl().isBlank()
                || config.apiKey() == null || config.apiKey().isBlank()) {
            throw new ExternalServiceException(
                    "MargdarshakAI provider is enabled but official base-url or api-key is not configured.",
                    false
            );
        }
        throw new ExternalServiceException(
                "MargdarshakAI has no publicly documented external question-generation API; disable app.question-provider.margdarshak.enabled to use MockQuestionProvider.",
                false
        );
    }
}
