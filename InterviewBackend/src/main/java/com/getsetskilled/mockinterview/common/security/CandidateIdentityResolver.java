package com.getsetskilled.mockinterview.common.security;

import com.getsetskilled.mockinterview.auth.service.JwtService;
import com.getsetskilled.mockinterview.common.exception.UnauthorizedCandidateException;
import com.getsetskilled.mockinterview.config.AppProperties;
import jakarta.servlet.http.HttpServletRequest;
import java.util.regex.Pattern;
import org.springframework.http.HttpHeaders;
import org.springframework.stereotype.Component;

@Component
public class CandidateIdentityResolver {

    private static final Pattern VALID_CANDIDATE_ID = Pattern.compile("^[a-zA-Z0-9._:@-]{1,100}$");
    private static final String BEARER_PREFIX = "Bearer ";

    private final AppProperties appProperties;
    private final JwtService jwtService;

    public CandidateIdentityResolver(AppProperties appProperties, JwtService jwtService) {
        this.appProperties = appProperties;
        this.jwtService = jwtService;
    }

    public CandidateIdentity resolve(HttpServletRequest request) {
        String authHeader = request.getHeader(HttpHeaders.AUTHORIZATION);
        if (authHeader != null && !authHeader.isBlank()) {
            if (!authHeader.regionMatches(true, 0, BEARER_PREFIX, 0, BEARER_PREFIX.length())) {
                throw new UnauthorizedCandidateException("Invalid Authorization header scheme. Expected Bearer token.");
            }
            String token = authHeader.substring(BEARER_PREFIX.length()).trim();
            JwtService.JwtClaims claims = jwtService.parseAndValidate(token);
            return new CandidateIdentity(claims.userId().toString());
        }

        if (appProperties.security().allowDefaultDemoCandidate()) {
            String headerName = appProperties.security().candidateHeaderName();
            String rawHeader = request.getHeader(headerName);
            if (rawHeader == null || rawHeader.isBlank()) {
                return new CandidateIdentity(appProperties.security().defaultDemoCandidateId());
            }
            String candidateId = rawHeader.trim();
            if (!VALID_CANDIDATE_ID.matcher(candidateId).matches()) {
                throw new UnauthorizedCandidateException(
                        "Invalid candidate identity format in header: " + headerName);
            }
            return new CandidateIdentity(candidateId);
        }

        throw new UnauthorizedCandidateException("Authentication required. Please log in.");
    }
}
