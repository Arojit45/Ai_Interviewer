package com.getsetskilled.mockinterview.session.mapper;

import com.getsetskilled.mockinterview.session.dto.SessionResponse;
import com.getsetskilled.mockinterview.session.dto.SessionSummaryResponse;
import com.getsetskilled.mockinterview.session.entity.InterviewSession;
import org.springframework.stereotype.Component;

@Component
public class SessionMapper {

    public SessionResponse toResponse(InterviewSession session) {
        return new SessionResponse(
                session.getId(),
                session.getCandidateId(),
                session.getSelectedTopics(),
                session.getTargetRole(),
                session.getDifficulty(),
                session.getTotalQuestions(),
                session.getCurrentQuestionIndex(),
                session.getStatus(),
                session.getStartedAt(),
                session.getCompletedAt(),
                session.getCreatedAt(),
                session.getUpdatedAt(),
                session.getVersion()
        );
    }

    public SessionSummaryResponse toSummaryResponse(InterviewSession session) {
        return new SessionSummaryResponse(
                session.getId(),
                session.getSelectedTopics(),
                session.getTargetRole(),
                session.getDifficulty(),
                session.getTotalQuestions(),
                session.getCurrentQuestionIndex(),
                session.getStatus(),
                session.getStartedAt(),
                session.getCompletedAt(),
                session.getCreatedAt()
        );
    }
}
