import { httpClient, unwrapData } from './httpClient';

export const evaluationApi = {
  async getEvaluationStatus(sessionId, signal) {
    const response = await httpClient.get(`/sessions/${sessionId}/evaluation-status`, { signal });
    return unwrapData(response);
  },

  async triggerEvaluation(sessionId) {
    const response = await httpClient.post(`/sessions/${sessionId}/evaluate`);
    return unwrapData(response);
  },
};
