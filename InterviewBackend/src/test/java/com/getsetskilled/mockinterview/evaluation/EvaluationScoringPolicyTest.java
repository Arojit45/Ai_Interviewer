package com.getsetskilled.mockinterview.evaluation;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.getsetskilled.mockinterview.common.exception.ExternalServiceException;
import com.getsetskilled.mockinterview.config.AppProperties;
import com.getsetskilled.mockinterview.evaluation.dto.GeminiEvaluationPayload;
import com.getsetskilled.mockinterview.evaluation.service.EvaluationScoringPolicy;
import java.util.List;
import org.junit.jupiter.api.Test;

class EvaluationScoringPolicyTest {

    private final EvaluationScoringPolicy policy = new EvaluationScoringPolicy(
            new AppProperties(
                    null, null, null, null, null, null,
                    new AppProperties.Evaluation(
                            new AppProperties.Evaluation.Weights(0.30, 0.20, 0.20, 0.15, 0.15),
                            null
                    )
            )
    );

    @Test
    void shouldComputeWeightedOverallScoreFromConfiguredWeights() {
        // 80*0.30 + 75*0.20 + 90*0.20 + 85*0.15 + 80*0.15 = 24 + 15 + 18 + 12.75 + 12 = 81.75 -> 82
        GeminiEvaluationPayload normalized = policy.validateAndNormalize(
                new GeminiEvaluationPayload(
                        80, 75, 90, 85, 80, 10, // intentionally wrong AI overallScore must be overridden
                        List.of("  Clear explanation  "),
                        List.of(" "),
                        "  Solid explanation of core concepts.  ",
                        List.of("Add complexity analysis")
                )
        );

        assertThat(normalized.overallScore()).isEqualTo(82);
        assertThat(normalized.strengths()).containsExactly("Clear explanation");
        assertThat(normalized.weaknesses()).isEmpty();
        assertThat(normalized.feedback()).isEqualTo("Solid explanation of core concepts.");
    }

    @Test
    void shouldRejectOutOfBoundsScoreOrBlankFeedback() {
        assertThatThrownBy(() -> policy.validateAndNormalize(
                new GeminiEvaluationPayload(101, 70, 70, 70, 70, 70, List.of(), List.of(), "ok", List.of())))
                .isInstanceOf(ExternalServiceException.class);

        assertThatThrownBy(() -> policy.validateAndNormalize(
                new GeminiEvaluationPayload(80, -1, 70, 70, 70, 70, List.of(), List.of(), "ok", List.of())))
                .isInstanceOf(ExternalServiceException.class);

        assertThatThrownBy(() -> policy.validateAndNormalize(
                new GeminiEvaluationPayload(80, 70, 70, 70, 70, 70, List.of(), List.of(), "  ", List.of())))
                .isInstanceOf(ExternalServiceException.class);
    }
}
