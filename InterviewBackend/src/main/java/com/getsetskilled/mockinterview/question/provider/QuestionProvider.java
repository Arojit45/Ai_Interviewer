package com.getsetskilled.mockinterview.question.provider;

import java.util.List;

public interface QuestionProvider {

    String getProviderName();

    List<GeneratedQuestion> generateQuestions(QuestionGenerationRequest request);
}
