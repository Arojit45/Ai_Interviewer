package com.getsetskilled.mockinterview.api;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.getsetskilled.mockinterview.evaluation.entity.EvaluationJob;
import com.getsetskilled.mockinterview.evaluation.repository.EvaluationJobRepository;
import com.getsetskilled.mockinterview.evaluation.service.AnswerEvaluationProcessor;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class InterviewApiIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private EvaluationJobRepository jobRepository;

    @Autowired
    private AnswerEvaluationProcessor evaluationProcessor;

    private String registerAndGetBearer(String username, String email) throws Exception {
        String body = String.format("""
                {
                  "username": "%s",
                  "email": "%s",
                  "phoneNumber": "9876543210",
                  "password": "Password123!"
                }
                """, username, email);

        MvcResult result = mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated())
                .andReturn();

        return "Bearer " + objectMapper.readTree(result.getResponse().getContentAsString())
                .path("data").path("accessToken").asText();
    }

    @Test
    void shouldRequireAuthenticationAndEnforceOwnership() throws Exception {
        mockMvc.perform(get("/api/v1/sessions"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("UNAUTHORIZED_CANDIDATE"));

        String aliceToken = registerAndGetBearer("Alice", "alice-own@example.com");
        String bobToken = registerAndGetBearer("Bob", "bob-own@example.com");

        String createBody = """
                {
                  "topics": ["Java", "Spring Boot"],
                  "targetRole": "Senior Java Developer",
                  "difficulty": "MEDIUM",
                  "questionCount": 2
                }
                """;

        MvcResult createResult = mockMvc.perform(post("/api/v1/sessions")
                        .header(HttpHeaders.AUTHORIZATION, aliceToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createBody))
                .andExpect(status().isCreated())
                .andExpect(header().exists("X-Correlation-Id"))
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.status").value("CREATED"))
                .andReturn();

        UUID sessionId = UUID.fromString(objectMapper.readTree(createResult.getResponse().getContentAsString())
                .path("data").path("id").asText());

        // Another candidate cannot access Alice's session
        mockMvc.perform(get("/api/v1/sessions/{sessionId}", sessionId)
                        .header(HttpHeaders.AUTHORIZATION, bobToken))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("FORBIDDEN_SESSION_ACCESS"));
    }

    @Test
    void shouldValidatePayloadsCleanly() throws Exception {
        String token = registerAndGetBearer("Alice Val", "alice-val@example.com");

        String invalidCreateBody = """
                {
                  "topics": [],
                  "targetRole": "",
                  "difficulty": "MEDIUM",
                  "questionCount": 25
                }
                """;

        mockMvc.perform(post("/api/v1/sessions")
                        .header(HttpHeaders.AUTHORIZATION, token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(invalidCreateBody))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.fieldErrors").isArray());
    }

    @Test
    void shouldExecuteFullEndToEndInterviewFlowAndExposeHealthAndOpenApi() throws Exception {
        String token = registerAndGetBearer("Alice E2E", "alice-e2e@example.com");
        String createBody = """
                {
                  "topics": ["Java", "SQL"],
                  "targetRole": "Backend Engineer",
                  "difficulty": "MEDIUM",
                  "questionCount": 2
                }
                """;

        MvcResult createResult = mockMvc.perform(post("/api/v1/sessions")
                        .header(HttpHeaders.AUTHORIZATION, token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createBody))
                .andExpect(status().isCreated())
                .andReturn();

        UUID sessionId = UUID.fromString(objectMapper.readTree(createResult.getResponse().getContentAsString())
                .path("data").path("id").asText());

        // Start session
        mockMvc.perform(post("/api/v1/sessions/{sessionId}/start", sessionId)
                        .header(HttpHeaders.AUTHORIZATION, token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("IN_PROGRESS"));

        // Fetch paginated questions
        mockMvc.perform(get("/api/v1/sessions/{sessionId}/questions?page=0&size=5", sessionId)
                        .header(HttpHeaders.AUTHORIZATION, token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content", hasSize(2)))
                .andExpect(jsonPath("$.data.totalElements").value(2));

        // Get current question (#1)
        MvcResult q1Result = mockMvc.perform(get("/api/v1/sessions/{sessionId}/questions/current", sessionId)
                        .header(HttpHeaders.AUTHORIZATION, token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.questionOrder").value(1))
                .andReturn();
        UUID q1Id = UUID.fromString(objectMapper.readTree(q1Result.getResponse().getContentAsString())
                .path("data").path("id").asText());

        // Submit answer #1
        String answerBody = String.format("""
                {
                  "questionId": "%s",
                  "transcript": "ConcurrentHashMap uses CAS and synchronized bucket nodes in Java 8 rather than locking the entire table, allowing lock-free reads.",
                  "answerDurationSeconds": 42,
                  "idempotencyKey": "api-idem-1"
                }
                """, q1Id);

        MvcResult answerResult = mockMvc.perform(post("/api/v1/sessions/{sessionId}/answers", sessionId)
                        .header(HttpHeaders.AUTHORIZATION, token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(answerBody))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.status").value("SUBMITTED"))
                .andExpect(jsonPath("$.data.evaluationJobStatus").value("PENDING"))
                .andReturn();

        UUID answer1Id = UUID.fromString(objectMapper.readTree(answerResult.getResponse().getContentAsString())
                .path("data").path("id").asText());

        // Idempotent replay returns 200 OK with same answerId
        mockMvc.perform(post("/api/v1/sessions/{sessionId}/answers", sessionId)
                        .header(HttpHeaders.AUTHORIZATION, token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(answerBody))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.id").value(answer1Id.toString()));

        // Get current question (#2) and skip it
        MvcResult q2Result = mockMvc.perform(get("/api/v1/sessions/{sessionId}/questions/current", sessionId)
                        .header(HttpHeaders.AUTHORIZATION, token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.questionOrder").value(2))
                .andReturn();
        UUID q2Id = UUID.fromString(objectMapper.readTree(q2Result.getResponse().getContentAsString())
                .path("data").path("id").asText());

        mockMvc.perform(post("/api/v1/sessions/{sessionId}/questions/{questionId}/skip", sessionId, q2Id)
                        .header(HttpHeaders.AUTHORIZATION, token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.sessionStatus").value("EVALUATION_PENDING"));

        // Report before evaluation completes returns 409 Conflict
        mockMvc.perform(get("/api/v1/sessions/{sessionId}/report", sessionId)
                        .header(HttpHeaders.AUTHORIZATION, token))
                .andExpect(status().isConflict());

        // Process queued evaluation jobs deterministically via MockAnswerEvaluator
        List<EvaluationJob> jobs = jobRepository.findBySessionId(sessionId);
        for (EvaluationJob job : jobs) {
            evaluationProcessor.processJob(job.getId(), "api-test-worker");
        }

        // Check evaluation status
        mockMvc.perform(get("/api/v1/sessions/{sessionId}/evaluation-status", sessionId)
                        .header(HttpHeaders.AUTHORIZATION, token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.sessionStatus").value("COMPLETED"))
                .andExpect(jsonPath("$.data.completedJobs").value(1))
                .andExpect(jsonPath("$.data.reportReady").value(true));

        // Fetch answer detail with completed evaluation
        mockMvc.perform(get("/api/v1/sessions/{sessionId}/answers/{answerId}", sessionId, answer1Id)
                        .header(HttpHeaders.AUTHORIZATION, token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.evaluation.status").value("COMPLETED"))
                .andExpect(jsonPath("$.data.evaluation.evaluatorProvider").value("mock-evaluator"));

        // Fetch final report
        mockMvc.perform(get("/api/v1/sessions/{sessionId}/report", sessionId)
                        .header(HttpHeaders.AUTHORIZATION, token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.answeredCount").value(1))
                .andExpect(jsonPath("$.data.skippedCount").value(1))
                .andExpect(jsonPath("$.data.topicBreakdown", hasSize(2)));

        // List paginated sessions for candidate
        mockMvc.perform(get("/api/v1/sessions?page=0&size=10", sessionId)
                        .header(HttpHeaders.AUTHORIZATION, token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content", hasSize(1)));

        // Health & OpenAPI probes
        mockMvc.perform(get("/actuator/health")).andExpect(status().isOk());
        mockMvc.perform(get("/actuator/health/readiness")).andExpect(status().isOk());
        mockMvc.perform(get("/actuator/health/liveness")).andExpect(status().isOk());
        MvcResult openApiResult = mockMvc.perform(get("/v3/api-docs")).andExpect(status().isOk()).andReturn();
        JsonNode openApiJson = objectMapper.readTree(openApiResult.getResponse().getContentAsString());
        org.assertj.core.api.Assertions.assertThat(openApiJson.path("paths").has("/api/v1/sessions")).isTrue();
        org.assertj.core.api.Assertions.assertThat(openApiJson.path("paths").has("/api/v1/auth/register")).isTrue();
    }
}
