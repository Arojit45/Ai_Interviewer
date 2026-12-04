package com.getsetskilled.mockinterview.question.provider;

import com.getsetskilled.mockinterview.common.exception.ValidationException;
import com.getsetskilled.mockinterview.integration.gemini.PromptSanitizer;
import com.getsetskilled.mockinterview.question.entity.QuestionCategory;
import com.getsetskilled.mockinterview.session.entity.DifficultyLevel;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

@Component
@ConditionalOnProperty(
        prefix = "app.question-provider.margdarshak",
        name = "enabled",
        havingValue = "false",
        matchIfMissing = true
)
public class MockQuestionProvider implements QuestionProvider {

    public static final String PROVIDER_NAME = "mock-question-provider";

    private record QuestionTemplate(
            String topic,
            QuestionCategory category,
            DifficultyLevel difficulty,
            String questionText,
            String evaluationCriteria
    ) {}

    private static final List<QuestionTemplate> QUESTION_BANK = List.of(
            // Java
            new QuestionTemplate("Java", QuestionCategory.TECHNICAL, DifficultyLevel.EASY,
                    "Explain the difference between equals() and == in Java, and why overriding hashCode() is important when overriding equals().",
                    "Distinguish reference equality vs logical equality; explain the hashCode/equals contract and impact on HashMap/HashSet."),
            new QuestionTemplate("Java", QuestionCategory.TECHNICAL, DifficultyLevel.EASY,
                    "What makes String immutable in Java, and what benefits does immutability provide in concurrent applications?",
                    "Mention final class/internal byte array, string pool, security, hashcode caching, and inherent thread safety."),
            new QuestionTemplate("Java", QuestionCategory.TECHNICAL, DifficultyLevel.MEDIUM,
                    "How does ConcurrentHashMap achieve high concurrency compared to Collections.synchronizedMap()?",
                    "Explain bucket-level CAS and synchronized bin locking in Java 8+, lock-free reads with volatile nodes, and no whole-map lock."),
            new QuestionTemplate("Java", QuestionCategory.TECHNICAL, DifficultyLevel.MEDIUM,
                    "Explain how the Java Garbage Collector identifies unreachable objects and compare G1GC with ZGC at a high level.",
                    "Explain GC roots reachability, generational hypothesis, G1 region-based evacuation pauses vs ZGC colored pointers and sub-millisecond pauses."),
            new QuestionTemplate("Java", QuestionCategory.TECHNICAL, DifficultyLevel.HARD,
                    "Describe the Java Memory Model happens-before guarantees and when volatile alone is insufficient for thread safety.",
                    "Cover visibility vs atomicity, instruction reordering, volatile read/write edge, compound check-then-act race conditions."),
            new QuestionTemplate("Java", QuestionCategory.TECHNICAL, DifficultyLevel.HARD,
                    "How do Java 21 virtual threads work under the hood, and when can thread pinning degrade scalability?",
                    "Explain M:N scheduling over carrier platform threads, continuation mounting/unmounting on blocking I/O, and pinning on synchronized blocks or JNI."),
            new QuestionTemplate("Java", QuestionCategory.TECHNICAL, DifficultyLevel.MEDIUM,
                    "What are the differences between checked exceptions, unchecked exceptions, and Java 8+ Optional for error handling?",
                    "Compare compile-time enforcement vs runtime propagation, appropriate API boundaries, and avoiding Optional misuse in fields/parameters."),
            new QuestionTemplate("Java", QuestionCategory.TECHNICAL, DifficultyLevel.EASY,
                    "Compare ArrayList and LinkedList in Java, including time complexity and CPU cache behavior.",
                    "Cover O(1) random access vs O(1) head/tail splice, contiguous array memory locality, and resizing amortized cost."),

            // Spring Boot
            new QuestionTemplate("Spring Boot", QuestionCategory.TECHNICAL, DifficultyLevel.EASY,
                    "How does Spring Boot auto-configuration work, and how can you conditionally enable or override a bean?",
                    "Explain @EnableAutoConfiguration, AutoConfiguration.imports, @ConditionalOnClass/@ConditionalOnMissingBean."),
            new QuestionTemplate("Spring Boot", QuestionCategory.TECHNICAL, DifficultyLevel.EASY,
                    "Compare @Component, @Service, and @Repository in Spring, including any special runtime behavior.",
                    "Note stereotype semantics and PersistenceExceptionTranslationPostProcessor exception translation on @Repository."),
            new QuestionTemplate("Spring Boot", QuestionCategory.TECHNICAL, DifficultyLevel.MEDIUM,
                    "Why does calling a @Transactional method from another method inside the same Spring bean bypass transaction boundaries?",
                    "Explain dynamic JDK/CGLIB proxies, self-invocation bypassing proxy interception, and fixes via separate beans or programmatic TransactionTemplate."),
            new QuestionTemplate("Spring Boot", QuestionCategory.TECHNICAL, DifficultyLevel.MEDIUM,
                    "What is the N+1 query problem in Spring Data JPA, and how do you diagnose and resolve it?",
                    "Describe 1 parent query + N lazy child queries; mention SQL logging, JOIN FETCH, @EntityGraph, batch fetching, and DTO projections."),
            new QuestionTemplate("Spring Boot", QuestionCategory.TECHNICAL, DifficultyLevel.HARD,
                    "How would you design graceful shutdown, connection pooling, and optimistic locking in a high-throughput Spring Boot service?",
                    "Discuss server.shutdown=graceful, HikariCP sizing and leak detection, @Version optimistic concurrency, and retry/conflict handling."),
            new QuestionTemplate("Spring Boot", QuestionCategory.TECHNICAL, DifficultyLevel.HARD,
                    "Explain transaction propagation levels REQUIRED vs REQUIRES_NEW and the connection-pool deadlock risk of REQUIRES_NEW.",
                    "Explain suspending outer transaction, holding two simultaneous DB connections from HikariCP, and pool exhaustion under load."),
            new QuestionTemplate("Spring Boot", QuestionCategory.TECHNICAL, DifficultyLevel.MEDIUM,
                    "How does Spring Security process an incoming HTTP request through its filter chain when validating JWT tokens?",
                    "Describe SecurityFilterChain, OncePerRequestFilter, SecurityContextHolder population, stateless session management, and 401/403 handlers."),
            new QuestionTemplate("Spring Boot", QuestionCategory.TECHNICAL, DifficultyLevel.EASY,
                    "Explain constructor injection vs field injection in Spring and why constructor injection is recommended.",
                    "Cover immutability, explicit dependencies, easier unit testing without reflection, and early circular-dependency detection."),

            // React
            new QuestionTemplate("React", QuestionCategory.TECHNICAL, DifficultyLevel.EASY,
                    "Explain the difference between props and state in React and why state updates should treat objects as immutable.",
                    "Explain external read-only inputs vs internal component state, shallow reference comparison, and triggering predictable re-renders."),
            new QuestionTemplate("React", QuestionCategory.TECHNICAL, DifficultyLevel.EASY,
                    "Why does React require a stable, unique key prop when rendering lists, and why is using array index often problematic?",
                    "Explain reconciliation diffing, DOM/component state preservation across insertions/reordering, and index mismatch bugs."),
            new QuestionTemplate("React", QuestionCategory.TECHNICAL, DifficultyLevel.MEDIUM,
                    "How does the useEffect dependency array work, and what causes stale closures or infinite re-render loops?",
                    "Explain closure capture per render, cleanup functions, missing/unstable object or function dependencies."),
            new QuestionTemplate("React", QuestionCategory.TECHNICAL, DifficultyLevel.MEDIUM,
                    "When should you use useMemo or useCallback, and why can overusing them hurt rather than help?",
                    "Explain referential equality for memoized children/effects vs memory and comparison overhead on trivial computations."),
            new QuestionTemplate("React", QuestionCategory.TECHNICAL, DifficultyLevel.HARD,
                    "How does React's concurrent rendering and useTransition improve responsiveness during expensive UI updates?",
                    "Discuss interruptible rendering, priority lanes, keeping urgent inputs responsive while deferring non-urgent state transitions."),
            new QuestionTemplate("React", QuestionCategory.TECHNICAL, DifficultyLevel.MEDIUM,
                    "How do controlled and uncontrolled components differ in React forms, and when would you choose each?",
                    "Compare React-state source of truth vs DOM refs, validation ergonomics, and re-render frequency."),
            new QuestionTemplate("React", QuestionCategory.TECHNICAL, DifficultyLevel.MEDIUM,
                    "What are common causes of unnecessary re-renders in React Context, and how do you structure context state to avoid them?",
                    "Mention splitting state/dispatch contexts, memoizing provider values, and colocation or state selectors."),

            // JavaScript
            new QuestionTemplate("JavaScript", QuestionCategory.TECHNICAL, DifficultyLevel.EASY,
                    "Explain lexical scoping and closures in JavaScript with a practical use case.",
                    "Describe inner functions retaining access to outer lexical environment after outer function returns; cite private state or factories."),
            new QuestionTemplate("JavaScript", QuestionCategory.TECHNICAL, DifficultyLevel.EASY,
                    "Compare var, let, and const in terms of scope, hoisting, and the Temporal Dead Zone.",
                    "Function vs block scope, initialization hoisting vs TDZ ReferenceError, reassignment vs object mutation."),
            new QuestionTemplate("JavaScript", QuestionCategory.TECHNICAL, DifficultyLevel.MEDIUM,
                    "Walk through how the JavaScript event loop schedules the call stack, microtask queue, and macrotask queue.",
                    "Explain single-threaded call stack, Promise.then/queueMicrotask draining before next macrotask/render."),
            new QuestionTemplate("JavaScript", QuestionCategory.TECHNICAL, DifficultyLevel.MEDIUM,
                    "Explain prototypal inheritance in JavaScript and how ES6 classes relate to prototypes.",
                    "Explain prototype chain lookup, Object.create, class syntactic sugar over constructor functions and prototype methods."),
            new QuestionTemplate("JavaScript", QuestionCategory.TECHNICAL, DifficultyLevel.HARD,
                    "How do WeakMap and WeakRef help prevent memory leaks, and what limitations do they impose compared to Map?",
                    "Explain weak key references enabling GC collection, non-iterability of WeakMap, and caching/metadata use cases."),
            new QuestionTemplate("JavaScript", QuestionCategory.TECHNICAL, DifficultyLevel.MEDIUM,
                    "How does async/await relate to Promises, and compare Promise.all vs Promise.allSettled vs Promise.race?",
                    "Explain syntactic sugar over Promise chains, fail-fast rejection vs settled status collection vs first-settled outcome."),
            new QuestionTemplate("JavaScript", QuestionCategory.TECHNICAL, DifficultyLevel.EASY,
                    "Explain how 'this' binding works across regular functions, arrow functions, call/apply, and bind.",
                    "Cover dynamic call-site binding vs lexical 'this' capture in arrow functions and explicit binding precedence."),

            // SQL
            new QuestionTemplate("SQL", QuestionCategory.TECHNICAL, DifficultyLevel.EASY,
                    "Compare INNER JOIN, LEFT JOIN, and a correlated subquery when querying parent-child tables.",
                    "Explain row preservation rules, NULL handling on unmatched rows, and performance tradeoffs."),
            new QuestionTemplate("SQL", QuestionCategory.TECHNICAL, DifficultyLevel.EASY,
                    "What is the difference between WHERE and HAVING in a SQL query?",
                    "Explain row-level filtering before GROUP BY vs group-level filtering after aggregation."),
            new QuestionTemplate("SQL", QuestionCategory.TECHNICAL, DifficultyLevel.MEDIUM,
                    "How do B-Tree composite indexes work, and why does column order in the index definition matter?",
                    "Explain leftmost prefix rule, range predicates stopping index usage for trailing columns, and index selectivity."),
            new QuestionTemplate("SQL", QuestionCategory.TECHNICAL, DifficultyLevel.MEDIUM,
                    "Compare READ COMMITTED, REPEATABLE READ, and SERIALIZABLE isolation levels in PostgreSQL.",
                    "Cover dirty reads, non-repeatable reads, phantom reads, MVCC snapshots, and serialization failures."),
            new QuestionTemplate("SQL", QuestionCategory.TECHNICAL, DifficultyLevel.HARD,
                    "How would you investigate and fix a PostgreSQL query that suddenly regresses from 15ms to 4 seconds in production?",
                    "Discuss EXPLAIN (ANALYZE, BUFFERS), stale statistics/ANALYZE, seq scan vs index scan, lock contention, and bloat."),
            new QuestionTemplate("SQL", QuestionCategory.TECHNICAL, DifficultyLevel.MEDIUM,
                    "Compare SQL window functions (ROW_NUMBER, RANK, DENSE_RANK) with GROUP BY aggregations and give a practical example.",
                    "Explain row-level retention without collapsing rows, PARTITION BY / ORDER BY framing, and tie-handling differences."),
            new QuestionTemplate("SQL", QuestionCategory.TECHNICAL, DifficultyLevel.EASY,
                    "What is the difference between a primary key, a unique constraint, and a foreign key with cascading behavior?",
                    "Cover entity identity and non-null guarantees, uniqueness indexing, and referential integrity across tables."),

            // Data Structures and Algorithms
            new QuestionTemplate("Data Structures and Algorithms", QuestionCategory.TECHNICAL, DifficultyLevel.EASY,
                    "Compare arrays, linked lists, and hash tables across lookup, insertion, and memory locality.",
                    "Discuss O(1) indexed/hash access vs O(n) traversal, cache friendliness, and resize overhead."),
            new QuestionTemplate("Data Structures and Algorithms", QuestionCategory.TECHNICAL, DifficultyLevel.MEDIUM,
                    "How would you design an LRU Cache with O(1) get and put operations?",
                    "Combine a HashMap with a doubly linked list to track recency and evict tail in O(1) time and O(capacity) space."),
            new QuestionTemplate("Data Structures and Algorithms", QuestionCategory.TECHNICAL, DifficultyLevel.MEDIUM,
                    "Compare BFS and DFS for graph traversal and give concrete scenarios where each is preferred.",
                    "BFS for unweighted shortest path/level order; DFS for cycle detection, topological sort, and path exploration; space complexity differences."),
            new QuestionTemplate("Data Structures and Algorithms", QuestionCategory.TECHNICAL, DifficultyLevel.HARD,
                    "Explain how you would find the median of a continuous stream of integers efficiently.",
                    "Use two heaps (max-heap for lower half, min-heap for upper half) giving O(log n) insertion and O(1) median lookup."),
            new QuestionTemplate("Data Structures and Algorithms", QuestionCategory.TECHNICAL, DifficultyLevel.HARD,
                    "How does Dijkstra's algorithm work, why does it fail on negative edge weights, and what is its time complexity with a binary heap?",
                    "Explain greedy relaxation invariant violated by negative edges, O((V + E) log V) complexity, and Bellman-Ford alternative."),
            new QuestionTemplate("Data Structures and Algorithms", QuestionCategory.TECHNICAL, DifficultyLevel.MEDIUM,
                    "Explain the two-pointer and sliding-window patterns, and describe a problem where sliding window reduces O(n^2) to O(n).",
                    "Cover monotonic window expansion/contraction invariants, amortized O(n) pointer movement, and concrete substring/subarray examples."),
            new QuestionTemplate("Data Structures and Algorithms", QuestionCategory.TECHNICAL, DifficultyLevel.EASY,
                    "How does binary search work, what precondition does it require, and how do you avoid integer overflow when computing mid?",
                    "Explain sorted search space halving in O(log n), loop boundary invariants, and low + (high - low) / 2."),

            // System Design
            new QuestionTemplate("System Design", QuestionCategory.SYSTEM_DESIGN, DifficultyLevel.EASY,
                    "What is the difference between horizontal and vertical scaling, and what makes a web service stateless?",
                    "Compare adding machines vs upgrading hardware; externalizing session state to DB/cache so any instance serves any request."),
            new QuestionTemplate("System Design", QuestionCategory.SYSTEM_DESIGN, DifficultyLevel.MEDIUM,
                    "How would you design an idempotent REST API for submitting interview answers or payments under flaky networks?",
                    "Cover client-generated idempotency keys, unique DB constraints, transactional storage, and returning the original result on replay."),
            new QuestionTemplate("System Design", QuestionCategory.SYSTEM_DESIGN, DifficultyLevel.MEDIUM,
                    "Design a rate limiter for an API gateway. Compare token bucket and sliding window algorithms.",
                    "Explain burst handling, memory/accuracy tradeoffs, distributed coordination vs local limiting, and HTTP 429 + Retry-After."),
            new QuestionTemplate("System Design", QuestionCategory.SYSTEM_DESIGN, DifficultyLevel.HARD,
                    "Design an asynchronous job processing pipeline backed by a relational database or message broker that survives pod restarts.",
                    "Cover durable persistence before ack, locking/claiming, stale-lock recovery, exponential backoff with jitter, idempotency, and dead-lettering."),
            new QuestionTemplate("System Design", QuestionCategory.SYSTEM_DESIGN, DifficultyLevel.HARD,
                    "How would you design a globally distributed URL shortener or notification service handling high read/write skew?",
                    "Discuss key generation/collision avoidance, caching/CDN, partitioning/sharding, async fan-out, and observability."),
            new QuestionTemplate("System Design", QuestionCategory.SYSTEM_DESIGN, DifficultyLevel.MEDIUM,
                    "Compare cache-aside, write-through, and write-behind caching strategies, and how you handle cache invalidation or thundering herds.",
                    "Cover consistency vs latency trade-offs, TTL + explicit invalidation, request coalescing/locking, and stale reads."),
            new QuestionTemplate("System Design", QuestionCategory.SYSTEM_DESIGN, DifficultyLevel.MEDIUM,
                    "How do load balancers route traffic across backend instances, and what is the purpose of health checks and circuit breakers?",
                    "Discuss L4 vs L7 routing, readiness vs liveness probes, failing fast under downstream degradation, and preventing cascading failures."),

            // Behavioral
            new QuestionTemplate("Behavioral", QuestionCategory.BEHAVIORAL, DifficultyLevel.EASY,
                    "Tell me about a challenging technical bug you debugged recently. How did you isolate the root cause?",
                    "Look for structured STAR narrative, hypothesis-driven debugging, evidence, fix, and preventive follow-up."),
            new QuestionTemplate("Behavioral", QuestionCategory.BEHAVIORAL, DifficultyLevel.MEDIUM,
                    "Describe a time you disagreed with a teammate or manager on a technical design. How did you resolve it?",
                    "Look for objective tradeoffs, active listening, data/prototypes, respectful alignment, and ownership."),
            new QuestionTemplate("Behavioral", QuestionCategory.BEHAVIORAL, DifficultyLevel.HARD,
                    "Tell me about a production incident or missed deadline you owned. What changed afterward in your process?",
                    "Look for blameless accountability, incident mitigation, root-cause postmortem, and concrete systemic improvements."),
            new QuestionTemplate("Behavioral", QuestionCategory.BEHAVIORAL, DifficultyLevel.MEDIUM,
                    "Describe a time you had to learn an unfamiliar codebase or technology quickly to deliver a feature under tight constraints.",
                    "Look for structured exploration, leveraging tests/docs, asking targeted questions, and delivering reliable outcomes."),

            // HR
            new QuestionTemplate("HR", QuestionCategory.HR, DifficultyLevel.EASY,
                    "Walk me through your background and what motivates you about this role and engineering team.",
                    "Evaluate clarity, alignment with target role, genuine motivation, and concise communication."),
            new QuestionTemplate("HR", QuestionCategory.HR, DifficultyLevel.MEDIUM,
                    "How do you prioritize competing deadlines when multiple stakeholders request urgent changes?",
                    "Look for impact assessment, transparent communication, negotiating scope/timelines, and calm execution."),
            new QuestionTemplate("HR", QuestionCategory.HR, DifficultyLevel.HARD,
                    "Where do you want to grow technically over the next two years, and how do you handle constructive critical feedback?",
                    "Evaluate self-awareness, growth mindset, openness to feedback, and realistic career trajectory."),
            new QuestionTemplate("HR", QuestionCategory.HR, DifficultyLevel.EASY,
                    "What kind of engineering culture and team collaboration style helps you do your best work?",
                    "Evaluate self-reflection, clarity on communication expectations, feedback cadence, and constructive team mindset.")
    );

    @Override
    public String getProviderName() {
        return PROVIDER_NAME;
    }

    @Override
    public List<GeneratedQuestion> generateQuestions(QuestionGenerationRequest request) {
        if (request.topics() == null || request.topics().isEmpty()) {
            throw new ValidationException("At least one topic must be selected.");
        }
        if (request.questionCount() <= 0) {
            throw new ValidationException("Question count must be greater than zero.");
        }

        List<String> normalizedTopics = request.topics().stream()
                .map(TopicNormalizer::normalize)
                .filter(t -> !t.isBlank())
                .distinct()
                .toList();

        if (normalizedTopics.isEmpty()) {
            throw new ValidationException("Selected topics cannot be blank.");
        }

        List<GeneratedQuestion> selected = new ArrayList<>(request.questionCount());
        Set<String> usedQuestions = new LinkedHashSet<>();

        // Always open the interview naturally with an interviewer greeting and self-introduction prompt
        GeneratedQuestion intro = createIntroQuestion(normalizedTopics, request.targetRole(), request.difficulty());
        selected.add(intro);
        usedQuestions.add(intro.questionText());

        int remaining = request.questionCount() - selected.size();
        if (remaining > 0) {
            selected.addAll(generateCuratedQuestions(
                    normalizedTopics,
                    request.targetRole(),
                    request.difficulty(),
                    remaining,
                    usedQuestions
            ));
        }
        return selected;
    }

    public GeneratedQuestion createIntroQuestion(
            List<String> normalizedTopics,
            String targetRole,
            DifficultyLevel difficulty
    ) {
        String safeRole = PromptSanitizer.sanitizeInline(targetRole, 120);
        if (safeRole.isBlank()) {
            safeRole = "Software Engineer";
        }
        String topic = normalizedTopics.contains("Behavioral")
                ? "Behavioral"
                : normalizedTopics.contains("HR")
                        ? "HR"
                        : "Introduction";
        QuestionCategory category = "HR".equals(topic) ? QuestionCategory.HR : QuestionCategory.BEHAVIORAL;
        String questionText = String.format(
                "Hello and welcome to your %s interview! Before we dive into the topics, could you introduce yourself, summarize your background, and share a recent project or technical challenge you are proud of?",
                safeRole
        );
        String criteria = "Evaluate clear, concise self-introduction, relevant experience summary, ownership in past projects, and communication confidence.";
        String metadata = String.format("{\"source\":\"interview-intro\",\"targetRole\":\"%s\"}",
                safeRole.replace("\"", ""));
        return new GeneratedQuestion(
                questionText,
                category,
                topic,
                difficulty,
                criteria,
                PROVIDER_NAME,
                metadata
        );
    }

    public List<GeneratedQuestion> generateCuratedQuestions(
            List<String> normalizedTopics,
            String targetRole,
            DifficultyLevel difficulty,
            int count,
            Set<String> usedQuestions
    ) {
        if (count <= 0) {
            return List.of();
        }

        Map<String, List<QuestionTemplate>> topicBuckets = new LinkedHashMap<>();
        for (String topic : normalizedTopics) {
            List<QuestionTemplate> candidates = findCandidatesForTopic(topic, difficulty);
            topicBuckets.put(topic, new ArrayList<>(candidates));
        }

        List<GeneratedQuestion> selected = new ArrayList<>(count);
        int round = 0;
        while (selected.size() < count) {
            boolean addedInRound = false;
            for (String topic : normalizedTopics) {
                if (selected.size() >= count) {
                    break;
                }
                List<QuestionTemplate> bucket = topicBuckets.get(topic);
                if (round < bucket.size()) {
                    QuestionTemplate template = bucket.get(round);
                    if (usedQuestions.add(template.questionText())) {
                        selected.add(toGeneratedQuestion(template, targetRole));
                        addedInRound = true;
                    }
                }
            }
            if (!addedInRound) {
                break;
            }
            round++;
        }

        // Fill remaining slots from curated bank matching requested difficulty first
        if (selected.size() < count) {
            List<QuestionTemplate> fallbackPool = new ArrayList<>(QUESTION_BANK);
            fallbackPool.sort((a, b) -> {
                int diffA = Math.abs(a.difficulty().ordinal() - difficulty.ordinal());
                int diffB = Math.abs(b.difficulty().ordinal() - difficulty.ordinal());
                return Integer.compare(diffA, diffB);
            });
            for (QuestionTemplate template : fallbackPool) {
                if (selected.size() >= count) {
                    break;
                }
                if (usedQuestions.add(template.questionText())) {
                    selected.add(toGeneratedQuestion(template, targetRole));
                }
            }
        }

        return selected;
    }

    public Set<String> getSupportedTopics() {
        Set<String> topics = new LinkedHashSet<>();
        for (QuestionTemplate template : QUESTION_BANK) {
            topics.add(template.topic());
        }
        return Collections.unmodifiableSet(topics);
    }

    private List<QuestionTemplate> findCandidatesForTopic(String topic, DifficultyLevel preferredDifficulty) {
        List<QuestionTemplate> exactTopic = QUESTION_BANK.stream()
                .filter(q -> q.topic().equalsIgnoreCase(topic))
                .sorted((a, b) -> {
                    int diffA = Math.abs(a.difficulty().ordinal() - preferredDifficulty.ordinal());
                    int diffB = Math.abs(b.difficulty().ordinal() - preferredDifficulty.ordinal());
                    return Integer.compare(diffA, diffB);
                })
                .toList();

        if (!exactTopic.isEmpty()) {
            return exactTopic;
        }

        // Support custom/unlisted topics gracefully with targeted role-aware technical questions
        return List.of(
                new QuestionTemplate(
                        topic,
                        QuestionCategory.TECHNICAL,
                        preferredDifficulty,
                        String.format("Explain the core architectural principles and common pitfalls when working with %s in production.", topic),
                        String.format("Assess practical %s knowledge, tradeoffs, failure modes, and clarity.", topic)
                ),
                new QuestionTemplate(
                        topic,
                        QuestionCategory.TECHNICAL,
                        preferredDifficulty,
                        String.format("Describe a real-world debugging or performance optimization challenge you solved using %s.", topic),
                        String.format("Evaluate hands-on %s troubleshooting depth and measurable impact.", topic)
                )
        );
    }

    private GeneratedQuestion toGeneratedQuestion(QuestionTemplate template, String targetRole) {
        String metadata = String.format("{\"source\":\"mock-bank\",\"targetRole\":\"%s\"}",
                targetRole == null ? "" : targetRole.replace("\"", ""));
        return new GeneratedQuestion(
                template.questionText(),
                template.category(),
                template.topic(),
                template.difficulty(),
                template.evaluationCriteria(),
                PROVIDER_NAME,
                metadata
        );
    }
}
