package com.getsetskilled.mockinterview.evaluation.controller;

import com.getsetskilled.mockinterview.common.response.ApiResponse;
import com.getsetskilled.mockinterview.common.security.CandidateIdentity;
import com.getsetskilled.mockinterview.evaluation.dto.EvaluationStatusResponse;
import com.getsetskilled.mockinterview.evaluation.dto.TriggerEvaluationResponse;
import com.getsetskilled.mockinterview.evaluation.service.EvaluationCommandService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.UUID;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/sessions/{sessionId}")
@Tag(name = "Answer Evaluation", description = "Track and trigger asynchronous answer evaluation jobs")
public class EvaluationController {

    private final EvaluationCommandService evaluationCommandService;

    public EvaluationController(EvaluationCommandService evaluationCommandService) {
        this.evaluationCommandService = evaluationCommandService;
    }

    @GetMapping("/evaluation-status")
    @Operation(summary = "Get asynchronous evaluation progress for an interview session")
    public ResponseEntity<ApiResponse<EvaluationStatusResponse>> getEvaluationStatus(
            @PathVariable UUID sessionId,
            @AuthenticationPrincipal CandidateIdentity candidate
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                evaluationCommandService.getEvaluationStatus(sessionId, candidate.candidateId())));
    }

    @PostMapping("/evaluate")
    @Operation(summary = "Enqueue missing evaluations or retry failed evaluation jobs for a session")
    public ResponseEntity<ApiResponse<TriggerEvaluationResponse>> triggerEvaluation(
            @PathVariable UUID sessionId,
            @AuthenticationPrincipal CandidateIdentity candidate
    ) {
        return ResponseEntity.accepted().body(ApiResponse.ok(
                evaluationCommandService.triggerEvaluation(sessionId, candidate.candidateId())));
    }
}
