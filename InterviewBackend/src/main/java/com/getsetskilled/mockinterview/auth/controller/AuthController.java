package com.getsetskilled.mockinterview.auth.controller;

import com.getsetskilled.mockinterview.auth.dto.AuthResponse;
import com.getsetskilled.mockinterview.auth.dto.LoginRequest;
import com.getsetskilled.mockinterview.auth.dto.RegisterRequest;
import com.getsetskilled.mockinterview.auth.dto.UserResponse;
import com.getsetskilled.mockinterview.auth.service.AuthService;
import com.getsetskilled.mockinterview.common.response.ApiResponse;
import com.getsetskilled.mockinterview.common.security.CandidateIdentity;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/auth")
@Tag(name = "Authentication", description = "Register, log in, and inspect the authenticated user profile")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    @Operation(summary = "Register a new candidate account with unique email")
    public ResponseEntity<ApiResponse<AuthResponse>> register(
            @Valid @RequestBody RegisterRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok(authService.register(request)));
    }

    @PostMapping("/login")
    @Operation(summary = "Authenticate with email and password to receive a JWT access token")
    public ResponseEntity<ApiResponse<AuthResponse>> login(
            @Valid @RequestBody LoginRequest request
    ) {
        return ResponseEntity.ok(ApiResponse.ok(authService.login(request)));
    }

    @GetMapping("/me")
    @Operation(summary = "Get the currently authenticated user profile")
    public ResponseEntity<ApiResponse<UserResponse>> me(
            @AuthenticationPrincipal CandidateIdentity identity
    ) {
        UUID userId = UUID.fromString(identity.candidateId());
        return ResponseEntity.ok(ApiResponse.ok(authService.getCurrentUser(userId)));
    }
}
