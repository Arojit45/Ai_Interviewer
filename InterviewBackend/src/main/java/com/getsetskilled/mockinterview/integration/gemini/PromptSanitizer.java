package com.getsetskilled.mockinterview.integration.gemini;

import java.security.SecureRandom;
import java.util.HexFormat;
import java.util.regex.Pattern;

/**
 * Neutralizes untrusted user-supplied text (roles, topics, transcripts) before embedding
 * into prompt templates so injected delimiters, newlines, or directives cannot escape data fences.
 */
public final class PromptSanitizer {

    private static final SecureRandom RANDOM = new SecureRandom();
    private static final Pattern CONTROL_CHARS_EXCEPT_NEWLINE = Pattern.compile("[\\p{Cc}\\p{Cf}&&[^\\n]]");
    private static final Pattern ALL_CONTROL_OR_FORMAT = Pattern.compile("[\\p{Cc}\\p{Cf}]+");
    private static final Pattern ANGLE_BRACKETS = Pattern.compile("[<>]+");
    private static final Pattern MULTI_WHITESPACE = Pattern.compile("\\s+");

    private PromptSanitizer() {
    }

    /**
     * Generates an unpredictable per-request boundary token so candidate text cannot forge closing delimiters.
     */
    public static String newBoundaryId() {
        byte[] bytes = new byte[6];
        RANDOM.nextBytes(bytes);
        return HexFormat.of().formatHex(bytes).toUpperCase();
    }

    /**
     * Sanitizes single-line metadata such as targetRole, topic names, or avoid hints.
     * Collapses newlines/control characters to spaces and removes angle brackets to prevent tag/header injection.
     */
    public static String sanitizeInline(String input, int maxLength) {
        if (input == null || input.isBlank()) {
            return "";
        }
        String cleaned = ALL_CONTROL_OR_FORMAT.matcher(input).replaceAll(" ");
        cleaned = ANGLE_BRACKETS.matcher(cleaned).replaceAll("");
        cleaned = cleaned.replace("`", "'");
        cleaned = MULTI_WHITESPACE.matcher(cleaned).replaceAll(" ").trim();
        if (cleaned.length() > maxLength) {
            return cleaned.substring(0, maxLength).trim();
        }
        return cleaned;
    }

    /**
     * Sanitizes multi-line candidate speech transcripts for placement inside a nonced data fence.
     */
    public static String sanitizeTranscript(String input, int maxLength) {
        if (input == null || input.isBlank()) {
            return "";
        }
        String normalized = input.replace("\r\n", "\n").replace('\r', '\n');
        normalized = CONTROL_CHARS_EXCEPT_NEWLINE.matcher(normalized).replaceAll(" ");
        // Neutralize angle-bracket/XML/fence delimiters so user text cannot mimic prompt boundaries
        normalized = ANGLE_BRACKETS.matcher(normalized).replaceAll(" ");
        normalized = normalized.replace("```", "'''");
        String trimmed = normalized.trim();
        if (trimmed.length() > maxLength) {
            return trimmed.substring(0, maxLength).trim();
        }
        return trimmed;
    }
}
