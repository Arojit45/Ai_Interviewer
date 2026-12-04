package com.getsetskilled.mockinterview.api;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@TestPropertySource(properties = {
        "app.rate-limit.enabled=true",
        "app.rate-limit.requests-per-minute=2"
})
class RateLimitTest {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void shouldReturn429WhenCandidateExceedsConfiguredRateLimit() throws Exception {
        mockMvc.perform(get("/api/v1/sessions").header("X-Candidate-Id", "rate-user"))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/v1/sessions").header("X-Candidate-Id", "rate-user"))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/v1/sessions").header("X-Candidate-Id", "rate-user"))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.code").value("RATE_LIMIT_EXCEEDED"));
    }
}
