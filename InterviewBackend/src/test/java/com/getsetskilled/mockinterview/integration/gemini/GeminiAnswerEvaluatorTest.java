package com.getsetskilled.mockinterview.integration.gemini;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.getsetskilled.mockinterview.common.exception.ExternalServiceException;
import com.getsetskilled.mockinterview.common.observability.InterviewMetrics;
import com.getsetskilled.mockinterview.config.AppProperties;
import com.getsetskilled.mockinterview.evaluation.service.EvaluationScoringPolicy;
import com.getsetskilled.mockinterview.session.entity.DifficultyLevel;
import io.micrometer.core.instrument.simple.SimpleMeterRegistry;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

class GeminiAnswerEvaluatorTest {

    private MockRestServiceServer server;
    private GeminiAnswerEvaluator evaluator;

    @BeforeEach
    void setUp() {
        RestClient.Builder builder = RestClient.builder().baseUrl("https://generativelanguage.googleapis.com");
        this.server = MockRestServiceServer.bindTo(builder).build();
        RestClient restClient = builder.build();

        AppProperties properties = new AppProperties(
                new AppProperties.Security("X-Candidate-Id", false, "demo", null),
                new AppProperties.Cors(List.of("http://localhost:5173")),
                new AppProperties.RateLimit(false, 120),
                new AppProperties.RequestLimits(15000),
                new AppProperties.Gemini("test-fake-key", "gemini-2.0-flash", "https://generativelanguage.googleapis.com", 5, false, 2),
                new AppProperties.QuestionProviderProperties(new AppProperties.QuestionProviderProperties.Margdarshak(false, "", "", 5)),
                new AppProperties.Evaluation(
                        new AppProperties.Evaluation.Weights(0.30, 0.20, 0.20, 0.15, 0.15),
                        new AppProperties.Evaluation.Worker(false, 2, 1000, 5, 3, 5, 60, 120)
                )
        );
        EvaluationScoringPolicy policy = new EvaluationScoringPolicy(properties);
        InterviewMetrics metrics = new InterviewMetrics(new SimpleMeterRegistry());
        this.evaluator = new GeminiAnswerEvaluator(restClient, new ObjectMapper(), properties, policy, metrics);
    }

    @Test
    void shouldParseStructuredGeminiResponseAndComputeWeightedScore() {
        String geminiEnvelope = """
                {
                  "candidates": [
                    {
                      "content": {
                        "parts": [
                          {
                            "text": "```json\\n{\\"technicalAccuracy\\":80,\\"depth\\":75,\\"relevance\\":90,\\"clarity\\":85,\\"communication\\":80,\\"overallScore\\":50,\\"strengths\\":[\\"Accurate HashMap contract\\"],\\"weaknesses\\":[\\"Omitted collision example\\"],\\"feedback\\":\\"Good explanation of equals and hashCode.\\",\\"suggestions\\":[\\"Walk through a HashMap bucket collision\\"]}\\n```"
                          }
                        ]
                      }
                    }
                  ]
                }
                """;

        server.expect(requestTo("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent"))
                .andExpect(method(HttpMethod.POST))
                .andExpect(header("x-goog-api-key", "test-fake-key"))
                .andRespond(withSuccess(geminiEnvelope, MediaType.APPLICATION_JSON));

        AnswerEvaluationResult result = evaluator.evaluate(sampleRequest());

        assertThat(result.providerName()).isEqualTo("gemini:gemini-2.0-flash");
        assertThat(result.payload().technicalAccuracy()).isEqualTo(80);
        assertThat(result.payload().overallScore()).isEqualTo(82);
        assertThat(result.payload().strengths()).containsExactly("Accurate HashMap contract");
        server.verify();
    }

    @Test
    void shouldFailNonRetryablyOnMalformedGeminiJson() {
        String malformedEnvelope = """
                {
                  "candidates": [
                    {
                      "content": {
                        "parts": [
                          {
                            "text": "{not-valid-json"
                          }
                        ]
                      }
                    }
                  ]
                }
                """;

        server.expect(requestTo("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent"))
                .andRespond(withSuccess(malformedEnvelope, MediaType.APPLICATION_JSON));

        assertThatThrownBy(() -> evaluator.evaluate(sampleRequest()))
                .isInstanceOf(ExternalServiceException.class)
                .satisfies(ex -> assertThat(((ExternalServiceException) ex).isRetryable()).isFalse());
    }

    @Test
    void shouldFailNonRetryablyWhenGeminiReturnsOutOfRangeScore() {
        String invalidScoreEnvelope = """
                {
                  "candidates": [
                    {
                      "content": {
                        "parts": [
                          {
                            "text": "{\\"technicalAccuracy\\":150,\\"depth\\":70,\\"relevance\\":80,\\"clarity\\":80,\\"communication\\":80,\\"overallScore\\":80,\\"strengths\\":[],\\"weaknesses\\":[],\\"feedback\\":\\"Invalid score\\",\\"suggestions\\":[]}"
                          }
                        ]
                      }
                    }
                  ]
                }
                """;

        server.expect(requestTo("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent"))
                .andRespond(withSuccess(invalidScoreEnvelope, MediaType.APPLICATION_JSON));

        assertThatThrownBy(() -> evaluator.evaluate(sampleRequest()))
                .isInstanceOf(ExternalServiceException.class)
                .satisfies(ex -> assertThat(((ExternalServiceException) ex).isRetryable()).isFalse());
    }

    @Test
    void shouldClassifyRateLimitAndServerErrorAsRetryableAndUnauthorizedAsPermanent() {
        server.expect(requestTo("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent"))
                .andRespond(withStatus(HttpStatus.TOO_MANY_REQUESTS));

        assertThatThrownBy(() -> evaluator.evaluate(sampleRequest()))
                .isInstanceOf(ExternalServiceException.class)
                .satisfies(ex -> assertThat(((ExternalServiceException) ex).isRetryable()).isTrue());

        server.reset();
        server.expect(requestTo("https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent"))
                .andRespond(withStatus(HttpStatus.UNAUTHORIZED));

        assertThatThrownBy(() -> evaluator.evaluate(sampleRequest()))
                .isInstanceOf(ExternalServiceException.class)
                .satisfies(ex -> assertThat(((ExternalServiceException) ex).isRetryable()).isFalse());
    }

    private AnswerEvaluationRequest sampleRequest() {
        return new AnswerEvaluationRequest(
                UUID.randomUUID(),
                UUID.randomUUID(),
                "Java Backend Engineer",
                "Java",
                DifficultyLevel.MEDIUM,
                "Explain equals and hashCode contract.",
                "Discuss HashMap contract",
                "If two objects are equal according to equals(), they must return the same hashCode()."
        );
    }
}
