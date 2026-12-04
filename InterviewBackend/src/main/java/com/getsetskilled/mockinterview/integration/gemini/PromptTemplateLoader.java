package com.getsetskilled.mockinterview.integration.gemini;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.springframework.core.io.ClassPathResource;

/**
 * Loads prompt templates (.st) from the classpath and performs single-pass placeholder substitution.
 */
public final class PromptTemplateLoader {

    private static final Pattern PLACEHOLDER_PATTERN = Pattern.compile("\\{([a-zA-Z0-9_]+)}");

    private PromptTemplateLoader() {
    }

    public static String load(String classpathLocation) {
        ClassPathResource resource = new ClassPathResource(classpathLocation);
        if (!resource.exists()) {
            throw new IllegalStateException("Prompt template not found on classpath: " + classpathLocation);
        }
        try (InputStream inputStream = resource.getInputStream()) {
            String content = new String(inputStream.readAllBytes(), StandardCharsets.UTF_8);
            if (content.isBlank()) {
                throw new IllegalStateException("Prompt template is blank: " + classpathLocation);
            }
            return content;
        } catch (IOException ex) {
            throw new IllegalStateException("Failed to read prompt template: " + classpathLocation, ex);
        }
    }

    public static String render(String template, Map<String, String> variables) {
        Matcher matcher = PLACEHOLDER_PATTERN.matcher(template);
        StringBuilder rendered = new StringBuilder(template.length());
        while (matcher.find()) {
            String key = matcher.group(1);
            String replacement = variables.get(key);
            if (replacement != null) {
                matcher.appendReplacement(rendered, Matcher.quoteReplacement(replacement));
            }
        }
        matcher.appendTail(rendered);
        return rendered.toString();
    }
}
