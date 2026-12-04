package com.getsetskilled.mockinterview.repository;

import static org.assertj.core.api.Assertions.assertThat;

import com.getsetskilled.mockinterview.session.entity.DifficultyLevel;
import com.getsetskilled.mockinterview.session.entity.InterviewSession;
import com.getsetskilled.mockinterview.session.repository.InterviewSessionRepository;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

@SpringBootTest
@Testcontainers(disabledWithoutDocker = true)
class PostgresTestcontainersIntegrationTest {

    @Container
    static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:16-alpine")
            .withDatabaseName("mock_interview")
            .withUsername("postgres")
            .withPassword("postgres");

    @DynamicPropertySource
    static void registerDatasourceProperties(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", POSTGRES::getJdbcUrl);
        registry.add("spring.datasource.username", POSTGRES::getUsername);
        registry.add("spring.datasource.password", POSTGRES::getPassword);
        registry.add("spring.datasource.driver-class-name", () -> "org.postgresql.Driver");
        registry.add("app.evaluation.worker.enabled", () -> "false");
    }

    @Autowired
    private InterviewSessionRepository sessionRepository;

    @Test
    void shouldRunFlywayMigrationsAndPersistSessionInRealPostgres() {
        InterviewSession saved = sessionRepository.saveAndFlush(new InterviewSession(
                UUID.randomUUID(),
                "tc-candidate",
                List.of("Java", "PostgreSQL"),
                "Staff Engineer",
                DifficultyLevel.HARD,
                3
        ));

        assertThat(sessionRepository.findByIdAndCandidateId(saved.getId(), "tc-candidate")).isPresent();
    }
}
