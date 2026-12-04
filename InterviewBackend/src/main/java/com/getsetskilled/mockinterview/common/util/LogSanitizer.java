package com.getsetskilled.mockinterview.common.util;

public final class LogSanitizer {

    private LogSanitizer() {}

    public static String summarizeError(Throwable throwable) {
        if (throwable == null) {
            return "unknown_error";
        }
        String message = throwable.getMessage();
        if (message == null || message.isBlank()) {
            return throwable.getClass().getSimpleName();
        }
        String sanitized = message.replaceAll("[\\r\\n\\t]+", " ").trim();
        if (sanitized.length() > 300) {
            sanitized = sanitized.substring(0, 300) + "...";
        }
        return throwable.getClass().getSimpleName() + ": " + sanitized;
    }
}
