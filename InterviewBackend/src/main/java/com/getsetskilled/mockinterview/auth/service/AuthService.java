package com.getsetskilled.mockinterview.auth.service;

import com.getsetskilled.mockinterview.auth.dto.AuthResponse;
import com.getsetskilled.mockinterview.auth.dto.LoginRequest;
import com.getsetskilled.mockinterview.auth.dto.RegisterRequest;
import com.getsetskilled.mockinterview.auth.dto.UserResponse;
import com.getsetskilled.mockinterview.auth.entity.UserAccount;
import com.getsetskilled.mockinterview.auth.repository.UserAccountRepository;
import com.getsetskilled.mockinterview.common.exception.ConflictException;
import com.getsetskilled.mockinterview.common.exception.ResourceNotFoundException;
import com.getsetskilled.mockinterview.common.exception.UnauthorizedCandidateException;
import java.util.Locale;
import java.util.UUID;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final UserAccountRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(
            UserAccountRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String normalizedEmail = normalizeEmail(request.email());
        if (userRepository.existsByEmailIgnoreCase(normalizedEmail)) {
            throw new ConflictException("An account with this email already exists.");
        }

        String passwordHash = passwordEncoder.encode(request.password());
        UserAccount user = new UserAccount(
                UUID.randomUUID(),
                request.username().trim(),
                normalizedEmail,
                request.phoneNumber().trim(),
                passwordHash
        );

        UserAccount saved;
        try {
            saved = userRepository.saveAndFlush(user);
        } catch (DataIntegrityViolationException ex) {
            throw new ConflictException("An account with this email already exists.");
        }

        String token = jwtService.generateToken(saved);
        return new AuthResponse(
                token,
                "Bearer",
                jwtService.getExpirationSeconds(),
                toUserResponse(saved)
        );
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        String normalizedEmail = normalizeEmail(request.email());
        UserAccount user = userRepository.findByEmailIgnoreCase(normalizedEmail)
                .orElseThrow(() -> new UnauthorizedCandidateException("Invalid email or password."));

        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new UnauthorizedCandidateException("Invalid email or password.");
        }

        String token = jwtService.generateToken(user);
        return new AuthResponse(
                token,
                "Bearer",
                jwtService.getExpirationSeconds(),
                toUserResponse(user)
        );
    }

    @Transactional(readOnly = true)
    public UserResponse getCurrentUser(UUID userId) {
        UserAccount user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User account not found."));
        return toUserResponse(user);
    }

    private String normalizeEmail(String email) {
        return email == null ? "" : email.trim().toLowerCase(Locale.ROOT);
    }

    private UserResponse toUserResponse(UserAccount user) {
        return new UserResponse(
                user.getId(),
                user.getUsername(),
                user.getEmail(),
                user.getPhoneNumber(),
                user.getCreatedAt()
        );
    }
}
