import { httpClient, unwrapData } from './httpClient';

export const answersApi = {
  async submitAnswer(sessionId, { questionId, transcript, answerDurationSeconds, idempotencyKey }) {
    const response = await httpClient.post(`/sessions/${sessionId}/answers`, {
      questionId,
      transcript,
      answerDurationSeconds,
      idempotencyKey,
    });
    return unwrapData(response);
  },

  async listAnswers(sessionId, { page = 0, size = 50 } = {}, signal) {
    const response = await httpClient.get(`/sessions/${sessionId}/answers`, {
      params: { page, size },
      signal,
    });
    return unwrapData(response);
  },

  async getAnswerDetail(sessionId, answerId, signal) {
    const response = await httpClient.get(`/sessions/${sessionId}/answers/${answerId}`, { signal });
    return unwrapData(response);
  },
};
