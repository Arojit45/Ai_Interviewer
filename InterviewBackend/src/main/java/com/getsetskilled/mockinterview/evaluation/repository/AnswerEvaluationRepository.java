package com.getsetskilled.mockinterview.evaluation.repository;

import com.getsetskilled.mockinterview.evaluation.entity.AnswerEvaluation;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AnswerEvaluationRepository extends JpaRepository<AnswerEvaluation, UUID> {

    Optional<AnswerEvaluation> findByAnswerId(UUID answerId);

    List<AnswerEvaluation> findByAnswerIdIn(Collection<UUID> answerIds);
}
