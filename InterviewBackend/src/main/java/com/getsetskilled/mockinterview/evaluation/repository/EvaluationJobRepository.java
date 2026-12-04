package com.getsetskilled.mockinterview.evaluation.repository;

import com.getsetskilled.mockinterview.evaluation.entity.EvaluationJob;
import com.getsetskilled.mockinterview.evaluation.entity.EvaluationJobStatus;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface EvaluationJobRepository extends JpaRepository<EvaluationJob, UUID> {

    Optional<EvaluationJob> findByAnswerId(UUID answerId);

    List<EvaluationJob> findBySessionId(UUID sessionId);

    long countBySessionIdAndStatus(UUID sessionId, EvaluationJobStatus status);

    @Query("""
            SELECT j FROM EvaluationJob j
            WHERE j.status = :status AND j.nextAttemptAt <= :now
            ORDER BY j.nextAttemptAt ASC, j.createdAt ASC
            """)
    List<EvaluationJob> findDueJobs(
            @Param("status") EvaluationJobStatus status,
            @Param("now") Instant now,
            Pageable pageable
    );

    @Modifying
    @Query("""
            UPDATE EvaluationJob j
            SET j.status = :pendingStatus,
                j.lockedAt = NULL,
                j.lockedBy = NULL,
                j.nextAttemptAt = :now,
                j.lastError = COALESCE(j.lastError, 'Recovered from stale processing lock after restart/timeout'),
                j.updatedAt = :now
            WHERE j.status = :processingStatus
              AND j.lockedAt < :staleThreshold
            """)
    int recoverStaleProcessingJobs(
            @Param("processingStatus") EvaluationJobStatus processingStatus,
            @Param("pendingStatus") EvaluationJobStatus pendingStatus,
            @Param("staleThreshold") Instant staleThreshold,
            @Param("now") Instant now
    );
}
