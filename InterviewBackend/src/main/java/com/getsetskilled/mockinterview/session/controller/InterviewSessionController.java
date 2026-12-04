package com.getsetskilled.mockinterview.session.controller;

import com.getsetskilled.mockinterview.common.response.ApiResponse;
import com.getsetskilled.mockinterview.common.response.PagedResponse;
import com.getsetskilled.mockinterview.common.security.CandidateIdentity;
import com.getsetskilled.mockinterview.session.dto.CreateSessionRequest;
import com.getsetskilled.mockinterview.session.dto.SessionResponse;
import com.getsetskilled.mockinterview.session.dto.SessionSummaryResponse;
import com.getsetskilled.mockinterview.session.entity.SessionStatus;
import com.getsetskilled.mockinterview.session.service.InterviewSessionService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/sessions")
@Tag(name = "Interview Sessions", description = "Create, inspect, and manage interview session lifecycle")
public class InterviewSessionController {

    private final InterviewSessionService sessionService;

    public InterviewSessionController(InterviewSessionService sessionService) {
        this.sessionService = sessionService;
    }

    @PostMapping
    @Operation(summary = "Create a new interview session with generated questions")
    public ResponseEntity<ApiResponse<SessionResponse>> createSession(
            @Valid @RequestBody CreateSessionRequest request,
            @AuthenticationPrincipal CandidateIdentity candidate
    ) {
        SessionResponse response = sessionService.createSession(request, candidate.candidateId());
        return ResponseEntity.status(HttpStatus.CREATED).body(ApiResponse.ok(response));
    }

    @GetMapping("/{sessionId}")
    @Operation(summary = "Get interview session details by ID")
    public ResponseEntity<ApiResponse<SessionResponse>> getSession(
            @PathVariable UUID sessionId,
            @AuthenticationPrincipal CandidateIdentity candidate
    ) {
        return ResponseEntity.ok(ApiResponse.ok(sessionService.getSession(sessionId, candidate.candidateId())));
    }

    @GetMapping
    @Operation(summary = "List candidate interview sessions with pagination")
    public ResponseEntity<ApiResponse<PagedResponse<SessionSummaryResponse>>> listSessions(
            @RequestParam(required = false) SessionStatus status,
            @ParameterObject @PageableDefault(size = 20, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable,
            @AuthenticationPrincipal CandidateIdentity candidate
    ) {
        Page<SessionSummaryResponse> page = sessionService.listSessions(candidate.candidateId(), status, pageable);
        return ResponseEntity.ok(ApiResponse.ok(PagedResponse.from(page)));
    }

    @PostMapping("/{sessionId}/start")
    @Operation(summary = "Start a CREATED interview session")
    public ResponseEntity<ApiResponse<SessionResponse>> startSession(
            @PathVariable UUID sessionId,
            @AuthenticationPrincipal CandidateIdentity candidate
    ) {
        return ResponseEntity.ok(ApiResponse.ok(sessionService.startSession(sessionId, candidate.candidateId())));
    }

    @PostMapping("/{sessionId}/complete")
    @Operation(summary = "Complete an IN_PROGRESS interview session or finalize pending evaluations")
    public ResponseEntity<ApiResponse<SessionResponse>> completeSession(
            @PathVariable UUID sessionId,
            @AuthenticationPrincipal CandidateIdentity candidate
    ) {
        return ResponseEntity.ok(ApiResponse.ok(sessionService.completeSession(sessionId, candidate.candidateId())));
    }

    @PostMapping("/{sessionId}/cancel")
    @Operation(summary = "Cancel an interview session")
    public ResponseEntity<ApiResponse<SessionResponse>> cancelSession(
            @PathVariable UUID sessionId,
            @AuthenticationPrincipal CandidateIdentity candidate
    ) {
        return ResponseEntity.ok(ApiResponse.ok(sessionService.cancelSession(sessionId, candidate.candidateId())));
    }
}
