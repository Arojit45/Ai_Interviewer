package com.getsetskilled.mockinterview.question.repository;

import com.getsetskilled.mockinterview.question.entity.InterviewQuestion;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface InterviewQuestionRepository extends JpaRepository<InterviewQuestion, UUID> {

    Page<InterviewQuestion> findBySessionIdOrderByQuestionOrderAsc(UUID sessionId, Pageable pageable);

    List<InterviewQuestion> findBySessionIdOrderByQuestionOrderAsc(UUID sessionId);

    Optional<InterviewQuestion> findBySessionIdAndQuestionOrder(UUID sessionId, int questionOrder);

    Optional<InterviewQuestion> findByIdAndSessionId(UUID id, UUID sessionId);
}
