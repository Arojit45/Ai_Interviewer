import { httpClient, unwrapData } from './httpClient';

export const questionsApi = {
  async listQuestions(sessionId, { page = 0, size = 20 } = {}, signal) {
    const response = await httpClient.get(`/sessions/${sessionId}/questions`, {
      params: { page, size },
      signal,
    });
    return unwrapData(response);
  },

  async getCurrentQuestion(sessionId, signal) {
    const response = await httpClient.get(`/sessions/${sessionId}/questions/current`, { signal });
    return unwrapData(response);
  },

  async skipQuestion(sessionId, questionId) {
    const response = await httpClient.post(`/sessions/${sessionId}/questions/${questionId}/skip`);
    return unwrapData(response);
  },
};
