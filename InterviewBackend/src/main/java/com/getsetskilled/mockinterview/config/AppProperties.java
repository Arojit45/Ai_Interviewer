package com.getsetskilled.mockinterview.config;

import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app")
public record AppProperties(
        Security security,
        Cors cors,
        RateLimit rateLimit,
        RequestLimits requestLimits,
        Gemini gemini,
        QuestionProviderProperties questionProvider,
        Evaluation evaluation
) {

    public record Security(
            String candidateHeaderName,
            boolean allowDefaultDemoCandidate,
            String defaultDemoCandidateId,
            Jwt jwt
    ) {
        public record Jwt(
                String secret,
                long expirationSeconds,
                String issuer
        ) {}
    }

    public record Cors(
            List<String> allowedOrigins
    ) {}

    public record RateLimit(
            boolean enabled,
            int requestsPerMinute
    ) {}

    public record RequestLimits(
            int maxTranscriptLength
    ) {}

    public record Gemini(
            String apiKey,
            String model,
            String baseUrl,
            int timeoutSeconds,
            boolean mockFallbackEnabled,
            int maxConcurrentRequests
    ) {}

    public record QuestionProviderProperties(
            Margdarshak margdarshak
    ) {
        public record Margdarshak(
                boolean enabled,
                String baseUrl,
                String apiKey,
                int timeoutSeconds
        ) {}
    }

    public record Evaluation(
            Weights weights,
            Worker worker
    ) {
        public record Weights(
                double technicalAccuracy,
                double depth,
                double relevance,
                double clarity,
                double communication
        ) {}

        public record Worker(
                boolean enabled,
                int concurrency,
                long pollIntervalMs,
                int batchSize,
                int maxAttempts,
                int baseBackoffSeconds,
                int maxBackoffSeconds,
                int staleLockSeconds
        ) {}
    }
}
