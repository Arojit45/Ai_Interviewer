package com.getsetskilled.mockinterview.report.controller;

import com.getsetskilled.mockinterview.common.response.ApiResponse;
import com.getsetskilled.mockinterview.common.security.CandidateIdentity;
import com.getsetskilled.mockinterview.report.dto.InterviewReportResponse;
import com.getsetskilled.mockinterview.report.service.InterviewReportService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.UUID;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/sessions/{sessionId}/report")
@Tag(name = "Interview Report", description = "Retrieve aggregated interview performance report")
public class InterviewReportController {

    private final InterviewReportService reportService;

    public InterviewReportController(InterviewReportService reportService) {
        this.reportService = reportService;
    }

    @GetMapping
    @Operation(summary = "Get generated performance report for a completed interview session")
    public ResponseEntity<ApiResponse<InterviewReportResponse>> getReport(
            @PathVariable UUID sessionId,
            @AuthenticationPrincipal CandidateIdentity candidate
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                reportService.getReport(sessionId, candidate.candidateId())));
    }
}
