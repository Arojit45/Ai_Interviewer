import { httpClient, unwrapData } from './httpClient';

export const reportsApi = {
  async getReport(sessionId, signal) {
    const response = await httpClient.get(`/sessions/${sessionId}/report`, { signal });
    return unwrapData(response);
  },
};
