package com.getsetskilled.mockinterview.question.provider;

import java.util.Locale;
import java.util.Map;

public final class TopicNormalizer {

    private static final Map<String, String> ALIASES = Map.ofEntries(
            Map.entry("java", "Java"),
            Map.entry("core java", "Java"),
            Map.entry("spring", "Spring Boot"),
            Map.entry("spring boot", "Spring Boot"),
            Map.entry("springboot", "Spring Boot"),
            Map.entry("react", "React"),
            Map.entry("reactjs", "React"),
            Map.entry("javascript", "JavaScript"),
            Map.entry("js", "JavaScript"),
            Map.entry("sql", "SQL"),
            Map.entry("postgresql", "SQL"),
            Map.entry("databases", "SQL"),
            Map.entry("dsa", "Data Structures and Algorithms"),
            Map.entry("data structures", "Data Structures and Algorithms"),
            Map.entry("algorithms", "Data Structures and Algorithms"),
            Map.entry("data structures and algorithms", "Data Structures and Algorithms"),
            Map.entry("system design", "System Design"),
            Map.entry("architecture", "System Design"),
            Map.entry("behavioral", "Behavioral"),
            Map.entry("behavioural", "Behavioral"),
            Map.entry("hr", "HR")
    );

    private TopicNormalizer() {}

    public static String normalize(String rawTopic) {
        if (rawTopic == null) {
            return "";
        }
        String trimmed = rawTopic.trim();
        String key = trimmed.toLowerCase(Locale.ROOT);
        return ALIASES.getOrDefault(key, trimmed);
    }
}
