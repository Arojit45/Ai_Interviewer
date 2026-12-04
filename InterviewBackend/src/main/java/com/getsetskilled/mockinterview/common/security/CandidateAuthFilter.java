package com.getsetskilled.mockinterview.common.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.getsetskilled.mockinterview.common.exception.UnauthorizedCandidateException;
import com.getsetskilled.mockinterview.common.observability.InterviewMetrics;
import com.getsetskilled.mockinterview.common.response.ApiErrorResponse;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.List;
import org.slf4j.MDC;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

public class CandidateAuthFilter extends OncePerRequestFilter {

    private final CandidateIdentityResolver identityResolver;
    private final ObjectMapper objectMapper;
    private final InterviewMetrics metrics;

    public CandidateAuthFilter(
            CandidateIdentityResolver identityResolver,
            ObjectMapper objectMapper,
            InterviewMetrics metrics
    ) {
        this.identityResolver = identityResolver;
        this.objectMapper = objectMapper;
        this.metrics = metrics;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getRequestURI();
        if ("OPTIONS".equalsIgnoreCase(request.getMethod())) {
            return true;
        }
        if ("/api/v1/auth/register".equals(path) || "/api/v1/auth/login".equals(path)) {
            return true;
        }
        return !path.startsWith("/api/");
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        try {
            CandidateIdentity identity = identityResolver.resolve(request);
            UsernamePasswordAuthenticationToken authentication = new UsernamePasswordAuthenticationToken(
                    identity,
                    null,
                    List.of(new SimpleGrantedAuthority("ROLE_CANDIDATE"))
            );
            SecurityContextHolder.getContext().setAuthentication(authentication);
            filterChain.doFilter(request, response);
        } catch (UnauthorizedCandidateException ex) {
            metrics.recordApiError(ex.getErrorCode(), HttpStatus.UNAUTHORIZED.value());
            response.setStatus(HttpStatus.UNAUTHORIZED.value());
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
            ApiErrorResponse body = ApiErrorResponse.of(
                    ex.getErrorCode(),
                    ex.getMessage(),
                    List.of(),
                    MDC.get(CorrelationIdFilter.MDC_KEY),
                    request.getRequestURI()
            );
            objectMapper.writeValue(response.getWriter(), body);
        }
    }
}
