package com.getsetskilled.mockinterview.session.service;

import com.getsetskilled.mockinterview.common.exception.ForbiddenSessionAccessException;
import com.getsetskilled.mockinterview.common.exception.ResourceNotFoundException;
import com.getsetskilled.mockinterview.session.entity.InterviewSession;
import com.getsetskilled.mockinterview.session.repository.InterviewSessionRepository;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class SessionAccessService {

    private final InterviewSessionRepository sessionRepository;

    public SessionAccessService(InterviewSessionRepository sessionRepository) {
        this.sessionRepository = sessionRepository;
    }

    @Transactional(readOnly = true)
    public InterviewSession requireOwnedSession(UUID sessionId, String candidateId) {
        InterviewSession session = sessionRepository.findById(sessionId)
                .orElseThrow(() -> new ResourceNotFoundException("Interview session not found: " + sessionId));

        if (!session.getCandidateId().equals(candidateId)) {
            throw new ForbiddenSessionAccessException("Access denied for session: " + sessionId);
        }
        return session;
    }

    public InterviewSession requireOwnedSessionWritable(UUID sessionId, String candidateId) {
        InterviewSession session = sessionRepository.findById(sessionId)
                .orElseThrow(() -> new ResourceNotFoundException("Interview session not found: " + sessionId));

        if (!session.getCandidateId().equals(candidateId)) {
            throw new ForbiddenSessionAccessException("Access denied for session: " + sessionId);
        }
        return session;
    }
}
