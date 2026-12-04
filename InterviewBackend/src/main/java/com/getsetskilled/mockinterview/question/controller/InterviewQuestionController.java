package com.getsetskilled.mockinterview.question.controller;

import com.getsetskilled.mockinterview.common.response.ApiResponse;
import com.getsetskilled.mockinterview.common.response.PagedResponse;
import com.getsetskilled.mockinterview.common.security.CandidateIdentity;
import com.getsetskilled.mockinterview.question.dto.QuestionResponse;
import com.getsetskilled.mockinterview.question.dto.SkipQuestionResponse;
import com.getsetskilled.mockinterview.question.service.InterviewQuestionService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.UUID;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/sessions/{sessionId}/questions")
@Tag(name = "Interview Questions", description = "Retrieve session questions and skip current question")
public class InterviewQuestionController {

    private final InterviewQuestionService questionService;

    public InterviewQuestionController(InterviewQuestionService questionService) {
        this.questionService = questionService;
    }

    @GetMapping
    @Operation(summary = "List questions for an interview session with pagination")
    public ResponseEntity<ApiResponse<PagedResponse<QuestionResponse>>> listQuestions(
            @PathVariable UUID sessionId,
            @ParameterObject @PageableDefault(size = 20) Pageable pageable,
            @AuthenticationPrincipal CandidateIdentity candidate
    ) {
        Page<QuestionResponse> page = questionService.listQuestions(sessionId, candidate.candidateId(), pageable);
        return ResponseEntity.ok(ApiResponse.ok(PagedResponse.from(page)));
    }

    @GetMapping("/current")
    @Operation(summary = "Get the current unanswered question in sequence")
    public ResponseEntity<ApiResponse<QuestionResponse>> getCurrentQuestion(
            @PathVariable UUID sessionId,
            @AuthenticationPrincipal CandidateIdentity candidate
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                questionService.getCurrentQuestion(sessionId, candidate.candidateId())));
    }

    @PostMapping("/{questionId}/skip")
    @Operation(summary = "Skip the current question and record it as SKIPPED")
    public ResponseEntity<ApiResponse<SkipQuestionResponse>> skipQuestion(
            @PathVariable UUID sessionId,
            @PathVariable UUID questionId,
            @AuthenticationPrincipal CandidateIdentity candidate
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                questionService.skipQuestion(sessionId, questionId, candidate.candidateId())));
    }
}
