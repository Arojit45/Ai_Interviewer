import { httpClient, unwrapData } from './httpClient';

export const sessionsApi = {
  async createSession({ topics, targetRole, difficulty, questionCount }, signal) {
    const response = await httpClient.post(
      '/sessions',
      { topics, targetRole, difficulty, questionCount },
      { signal }
    );
    return unwrapData(response);
  },

  async getSession(sessionId, signal) {
    const response = await httpClient.get(`/sessions/${sessionId}`, { signal });
    return unwrapData(response);
  },

  async listSessions({ page = 0, size = 10, sort = 'createdAt,desc', status } = {}, signal) {
    const params = { page, size, sort };
    if (status) {
      params.status = status;
    }
    const response = await httpClient.get('/sessions', { params, signal });
    return unwrapData(response);
  },

  async startSession(sessionId) {
    const response = await httpClient.post(`/sessions/${sessionId}/start`);
    return unwrapData(response);
  },

  async completeSession(sessionId) {
    const response = await httpClient.post(`/sessions/${sessionId}/complete`);
    return unwrapData(response);
  },

  async cancelSession(sessionId) {
    const response = await httpClient.post(`/sessions/${sessionId}/cancel`);
    return unwrapData(response);
  },
};
