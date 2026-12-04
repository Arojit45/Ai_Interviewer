package com.getsetskilled.mockinterview.answer.controller;

import com.getsetskilled.mockinterview.answer.dto.AnswerDetailResponse;
import com.getsetskilled.mockinterview.answer.dto.AnswerResponse;
import com.getsetskilled.mockinterview.answer.dto.SubmitAnswerRequest;
import com.getsetskilled.mockinterview.answer.service.InterviewAnswerService;
import com.getsetskilled.mockinterview.answer.service.InterviewAnswerService.SubmissionResult;
import com.getsetskilled.mockinterview.common.response.ApiResponse;
import com.getsetskilled.mockinterview.common.response.PagedResponse;
import com.getsetskilled.mockinterview.common.security.CandidateIdentity;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/sessions/{sessionId}/answers")
@Tag(name = "Interview Answers", description = "Submit transcripts idempotently and retrieve submitted answers")
public class InterviewAnswerController {

    private final InterviewAnswerService answerService;

    public InterviewAnswerController(InterviewAnswerService answerService) {
        this.answerService = answerService;
    }

    @PostMapping
    @Operation(summary = "Submit an answer transcript for the current question")
    public ResponseEntity<ApiResponse<AnswerResponse>> submitAnswer(
            @PathVariable UUID sessionId,
            @Valid @RequestBody SubmitAnswerRequest request,
            @AuthenticationPrincipal CandidateIdentity candidate
    ) {
        SubmissionResult result = answerService.submitAnswer(sessionId, request, candidate.candidateId());
        HttpStatus status = result.created() ? HttpStatus.CREATED : HttpStatus.OK;
        return ResponseEntity.status(status).body(ApiResponse.ok(result.response()));
    }

    @GetMapping
    @Operation(summary = "List answers for an interview session with pagination")
    public ResponseEntity<ApiResponse<PagedResponse<AnswerResponse>>> listAnswers(
            @PathVariable UUID sessionId,
            @ParameterObject @PageableDefault(size = 20) Pageable pageable,
            @AuthenticationPrincipal CandidateIdentity candidate
    ) {
        Page<AnswerResponse> page = answerService.listAnswers(sessionId, candidate.candidateId(), pageable);
        return ResponseEntity.ok(ApiResponse.ok(PagedResponse.from(page)));
    }

    @GetMapping("/{answerId}")
    @Operation(summary = "Get answer details and its AI evaluation if completed")
    public ResponseEntity<ApiResponse<AnswerDetailResponse>> getAnswerDetail(
            @PathVariable UUID sessionId,
            @PathVariable UUID answerId,
            @AuthenticationPrincipal CandidateIdentity candidate
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                answerService.getAnswerDetail(sessionId, answerId, candidate.candidateId())));
    }
}
