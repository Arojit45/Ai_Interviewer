package com.getsetskilled.mockinterview.auth.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.getsetskilled.mockinterview.auth.entity.UserAccount;
import com.getsetskilled.mockinterview.common.exception.UnauthorizedCandidateException;
import com.getsetskilled.mockinterview.config.AppProperties;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.Base64;
import java.util.Map;
import java.util.UUID;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;

@Service
public class JwtService {

    private static final Logger log = LoggerFactory.getLogger(JwtService.class);
    private static final Base64.Encoder URL_ENCODER = Base64.getUrlEncoder().withoutPadding();
    private static final Base64.Decoder URL_DECODER = Base64.getUrlDecoder();
    private static final String HEADER_JSON = "{\"alg\":\"HS256\",\"typ\":\"JWT\"}";

    public record JwtClaims(UUID userId, String email, String username) {}

    private final byte[] signingKeyBytes;
    private final long expirationSeconds;
    private final String issuer;
    private final ObjectMapper objectMapper;

    public JwtService(AppProperties appProperties, ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
        var jwt = appProperties.security().jwt();
        String configuredSecret = jwt != null && jwt.secret() != null ? jwt.secret().trim() : "";
        if (configuredSecret.isEmpty() || configuredSecret.startsWith("dev-only-")) {
            log.warn("Using default development JWT secret. Set JWT_SECRET in environment for production.");
        }
        this.signingKeyBytes = sha256(configuredSecret.isEmpty()
                ? "fallback-dev-jwt-secret-key-change-me"
                : configuredSecret);
        this.expirationSeconds = jwt != null && jwt.expirationSeconds() > 0 ? jwt.expirationSeconds() : 86400L;
        this.issuer = jwt != null && jwt.issuer() != null && !jwt.issuer().isBlank()
                ? jwt.issuer()
                : "ai-mock-interview-backend";
    }

    public String generateToken(UserAccount user) {
        try {
            long nowEpoch = Instant.now().getEpochSecond();
            long expEpoch = nowEpoch + expirationSeconds;

            Map<String, Object> payload = Map.of(
                    "sub", user.getId().toString(),
                    "email", user.getEmail(),
                    "username", user.getUsername(),
                    "iss", issuer,
                    "iat", nowEpoch,
                    "exp", expEpoch
            );

            String encodedHeader = URL_ENCODER.encodeToString(HEADER_JSON.getBytes(StandardCharsets.UTF_8));
            String encodedPayload = URL_ENCODER.encodeToString(
                    objectMapper.writeValueAsBytes(payload));
            String signingInput = encodedHeader + "." + encodedPayload;
            String signature = URL_ENCODER.encodeToString(hmacSha256(signingInput));
            return signingInput + "." + signature;
        } catch (Exception ex) {
            throw new IllegalStateException("Failed to generate JWT access token", ex);
        }
    }

    public JwtClaims parseAndValidate(String token) {
        if (token == null || token.isBlank()) {
            throw new UnauthorizedCandidateException("Missing authentication token.");
        }
        String[] parts = token.split("\\.");
        if (parts.length != 3) {
            throw new UnauthorizedCandidateException("Malformed authentication token.");
        }

        try {
            String signingInput = parts[0] + "." + parts[1];
            byte[] expectedSig = hmacSha256(signingInput);
            byte[] providedSig = URL_DECODER.decode(parts[2]);

            if (!MessageDigest.isEqual(expectedSig, providedSig)) {
                throw new UnauthorizedCandidateException("Invalid authentication token signature.");
            }

            byte[] payloadBytes = URL_DECODER.decode(parts[1]);
            JsonNode claims = objectMapper.readTree(payloadBytes);

            long exp = claims.path("exp").asLong(0L);
            if (exp <= Instant.now().getEpochSecond()) {
                throw new UnauthorizedCandidateException("Authentication token has expired. Please log in again.");
            }

            String sub = claims.path("sub").asText("");
            if (sub.isBlank()) {
                throw new UnauthorizedCandidateException("Authentication token is missing subject.");
            }

            UUID userId = UUID.fromString(sub);
            String email = claims.path("email").asText("");
            String username = claims.path("username").asText("");
            return new JwtClaims(userId, email, username);
        } catch (UnauthorizedCandidateException ex) {
            throw ex;
        } catch (Exception ex) {
            throw new UnauthorizedCandidateException("Invalid authentication token.");
        }
    }

    public long getExpirationSeconds() {
        return expirationSeconds;
    }

    private byte[] hmacSha256(String data) throws GeneralSecurityException {
        Mac mac = Mac.getInstance("HmacSHA256");
        mac.init(new SecretKeySpec(signingKeyBytes, "HmacSHA256"));
        return mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
    }

    private byte[] sha256(String value) {
        try {
            return MessageDigest.getInstance("SHA-256")
                    .digest(value.getBytes(StandardCharsets.UTF_8));
        } catch (GeneralSecurityException ex) {
            throw new IllegalStateException("SHA-256 algorithm unavailable", ex);
        }
    }
}
