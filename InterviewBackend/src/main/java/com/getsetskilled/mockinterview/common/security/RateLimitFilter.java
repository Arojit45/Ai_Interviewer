package com.getsetskilled.mockinterview.common.security;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.getsetskilled.mockinterview.common.observability.InterviewMetrics;
import com.getsetskilled.mockinterview.common.response.ApiErrorResponse;
import com.getsetskilled.mockinterview.config.AppProperties;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.List;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicInteger;
import org.slf4j.MDC;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

public class RateLimitFilter extends OncePerRequestFilter {

    private static final long WINDOW_MILLIS = 60_000L;

    private final AppProperties appProperties;
    private final ObjectMapper objectMapper;
    private final InterviewMetrics metrics;
    private final ConcurrentHashMap<String, WindowCounter> buckets = new ConcurrentHashMap<>();
    private final AtomicInteger requestCounter = new AtomicInteger(0);

    public RateLimitFilter(
            AppProperties appProperties,
            ObjectMapper objectMapper,
            InterviewMetrics metrics
    ) {
        this.appProperties = appProperties;
        this.objectMapper = objectMapper;
        this.metrics = metrics;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        if (!appProperties.rateLimit().enabled()) {
            return true;
        }
        String path = request.getRequestURI();
        return !path.startsWith("/api/") || "OPTIONS".equalsIgnoreCase(request.getMethod());
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        int limit = Math.max(1, appProperties.rateLimit().requestsPerMinute());
        long currentWindow = System.currentTimeMillis() / WINDOW_MILLIS;
        String key = resolveBucketKey(request);

        if (requestCounter.incrementAndGet() % 500 == 0) {
            pruneOldBuckets(currentWindow);
        }

        WindowCounter counter = buckets.compute(key, (k, existing) -> {
            if (existing == null || existing.window != currentWindow) {
                return new WindowCounter(currentWindow);
            }
            return existing;
        });

        int used = counter.count.incrementAndGet();
        response.setHeader("X-RateLimit-Limit", String.valueOf(limit));
        response.setHeader("X-RateLimit-Remaining", String.valueOf(Math.max(0, limit - used)));

        if (used > limit) {
            metrics.recordApiError("RATE_LIMIT_EXCEEDED", HttpStatus.TOO_MANY_REQUESTS.value());
            response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
            response.setHeader("Retry-After", "60");
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
            ApiErrorResponse body = ApiErrorResponse.of(
                    "RATE_LIMIT_EXCEEDED",
                    "Too many requests. Please retry after a short delay.",
                    List.of(),
                    MDC.get(CorrelationIdFilter.MDC_KEY),
                    request.getRequestURI()
            );
            objectMapper.writeValue(response.getWriter(), body);
            return;
        }

        filterChain.doFilter(request, response);
    }

    private String resolveBucketKey(HttpServletRequest request) {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.getPrincipal() instanceof CandidateIdentity identity) {
            return "cand:" + identity.candidateId();
        }
        return "ip:" + request.getRemoteAddr();
    }

    private void pruneOldBuckets(long currentWindow) {
        buckets.entrySet().removeIf(entry -> entry.getValue().window < currentWindow - 1);
    }

    private static final class WindowCounter {
        private final long window;
        private final AtomicInteger count = new AtomicInteger(0);

        private WindowCounter(long window) {
            this.window = window;
        }
    }
}
