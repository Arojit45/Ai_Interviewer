package com.getsetskilled.mockinterview.common.security;

import com.getsetskilled.mockinterview.common.exception.UnauthorizedCandidateException;
import com.getsetskilled.mockinterview.config.AppProperties;
import jakarta.servlet.http.HttpServletRequest;
import java.util.regex.Pattern;
import org.springframework.stereotype.Component;

@Component
public class CandidateIdentityResolver {

    private static final Pattern VALID_CANDIDATE_ID = Pattern.compile("^[a-zA-Z0-9._:@-]{1,100}$");

    private final AppProperties appProperties;

    public CandidateIdentityResolver(AppProperties appProperties) {
        this.appProperties = appProperties;
    }

    public CandidateIdentity resolve(HttpServletRequest request) {
        String headerName = appProperties.security().candidateHeaderName();
        String rawHeader = request.getHeader(headerName);

        if (rawHeader == null || rawHeader.isBlank()) {
            if (appProperties.security().allowDefaultDemoCandidate()) {
                return new CandidateIdentity(appProperties.security().defaultDemoCandidateId());
            }
            throw new UnauthorizedCandidateException(
                    "Missing required candidate identity header: " + headerName);
        }

        String candidateId = rawHeader.trim();
        if (!VALID_CANDIDATE_ID.matcher(candidateId).matches()) {
            throw new UnauthorizedCandidateException(
                    "Invalid candidate identity format in header: " + headerName);
        }

        return new CandidateIdentity(candidateId);
    }
}
