package com.getsetskilled.mockinterview.integration.gemini;

import com.fasterxml.jackson.databind.JsonNode;

/**
 * Shared response envelope utilities for Google Gemini Interactions API calls.
 */
final class GeminiInteractionsSupport {

    private GeminiInteractionsSupport() {
    }

    static String extractOutputText(JsonNode root) {
        JsonNode steps = root.path("steps");
        if (steps.isArray()) {
            for (int i = steps.size() - 1; i >= 0; i--) {
                JsonNode step = steps.get(i);
                if ("model_output".equals(step.path("type").asText())) {
                    JsonNode content = step.path("content");
                    if (content.isArray() && !content.isEmpty()) {
                        String text = content.get(0).path("text").asText("");
                        if (!text.isBlank()) {
                            return text;
                        }
                    }
                }
            }
        }

        JsonNode outputs = root.path("outputs");
        if (outputs.isArray()) {
            for (int i = outputs.size() - 1; i >= 0; i--) {
                JsonNode output = outputs.get(i);
                if ("text".equals(output.path("type").asText())) {
                    String text = output.path("text").asText("");
                    if (!text.isBlank()) {
                        return text;
                    }
                }
            }
        }

        JsonNode candidates = root.path("candidates");
        if (candidates.isArray() && !candidates.isEmpty()) {
            JsonNode parts = candidates.get(0).path("content").path("parts");
            if (parts.isArray() && !parts.isEmpty()) {
                return parts.get(0).path("text").asText("");
            }
        }
        return "";
    }

    static String stripMarkdownCodeFence(String raw) {
        String trimmed = raw.trim();
        if (trimmed.startsWith("```")) {
            int firstNewline = trimmed.indexOf('\n');
            if (firstNewline > 0) {
                trimmed = trimmed.substring(firstNewline + 1);
            }
            if (trimmed.endsWith("```")) {
                trimmed = trimmed.substring(0, trimmed.length() - 3);
            }
        }
        return trimmed.trim();
    }
}
