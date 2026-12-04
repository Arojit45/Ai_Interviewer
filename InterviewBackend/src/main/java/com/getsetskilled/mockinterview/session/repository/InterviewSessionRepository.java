package com.getsetskilled.mockinterview.session.repository;

import com.getsetskilled.mockinterview.session.entity.InterviewSession;
import com.getsetskilled.mockinterview.session.entity.SessionStatus;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface InterviewSessionRepository extends JpaRepository<InterviewSession, UUID> {

    Optional<InterviewSession> findByIdAndCandidateId(UUID id, String candidateId);

    Page<InterviewSession> findByCandidateId(String candidateId, Pageable pageable);

    Page<InterviewSession> findByCandidateIdAndStatus(String candidateId, SessionStatus status, Pageable pageable);
}
