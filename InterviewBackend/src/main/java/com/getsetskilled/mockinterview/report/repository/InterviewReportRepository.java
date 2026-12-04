package com.getsetskilled.mockinterview.report.repository;

import com.getsetskilled.mockinterview.report.entity.InterviewReport;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface InterviewReportRepository extends JpaRepository<InterviewReport, UUID> {

    Optional<InterviewReport> findBySessionId(UUID sessionId);
}
