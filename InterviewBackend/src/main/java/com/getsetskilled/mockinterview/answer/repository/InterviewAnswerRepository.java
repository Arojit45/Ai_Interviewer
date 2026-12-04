package com.getsetskilled.mockinterview.answer.repository;

import com.getsetskilled.mockinterview.answer.entity.AnswerStatus;
import com.getsetskilled.mockinterview.answer.entity.InterviewAnswer;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface InterviewAnswerRepository extends JpaRepository<InterviewAnswer, UUID> {

    Optional<InterviewAnswer> findByIdAndSessionId(UUID id, UUID sessionId);

    Optional<InterviewAnswer> findBySessionIdAndQuestionId(UUID sessionId, UUID questionId);

    Optional<InterviewAnswer> findBySessionIdAndIdempotencyKey(UUID sessionId, String idempotencyKey);

    Page<InterviewAnswer> findBySessionIdOrderBySubmittedAtAsc(UUID sessionId, Pageable pageable);

    List<InterviewAnswer> findBySessionIdOrderBySubmittedAtAsc(UUID sessionId);

    List<InterviewAnswer> findBySessionIdAndStatus(UUID sessionId, AnswerStatus status);

    long countBySessionId(UUID sessionId);

    long countBySessionIdAndStatus(UUID sessionId, AnswerStatus status);
}
