package com.getsetskilled.mockinterview.common.response;

import java.time.Instant;
import org.slf4j.MDC;

public record ApiResponse<T>(
        boolean success,
        T data,
        Instant timestamp,
        String correlationId
) {
    public static <T> ApiResponse<T> ok(T data) {
        return new ApiResponse<>(true, data, Instant.now(), MDC.get("correlationId"));
    }
}
