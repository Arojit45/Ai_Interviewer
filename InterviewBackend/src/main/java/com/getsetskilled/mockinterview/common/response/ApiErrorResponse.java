package com.getsetskilled.mockinterview.common.response;

import java.time.Instant;
import java.util.List;

public record ApiErrorResponse(
        boolean success,
        String code,
        String message,
        List<FieldErrorDetail> fieldErrors,
        Instant timestamp,
        String correlationId,
        String path
) {
    public record FieldErrorDetail(String field, String message) {}

    public static ApiErrorResponse of(
            String code,
            String message,
            List<FieldErrorDetail> fieldErrors,
            String correlationId,
            String path
    ) {
        return new ApiErrorResponse(
                false,
                code,
                message,
                fieldErrors == null ? List.of() : fieldErrors,
                Instant.now(),
                correlationId,
                path
        );
    }
}
