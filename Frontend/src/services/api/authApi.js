import { httpClient, unwrapData } from './httpClient';

export const authApi = {
  async register({ username, email, phoneNumber, password }) {
    const response = await httpClient.post('/auth/register', {
      username,
      email,
      phoneNumber,
      password,
    });
    return unwrapData(response);
  },

  async login({ email, password }) {
    const response = await httpClient.post('/auth/login', {
      email,
      password,
    });
    return unwrapData(response);
  },

  async getMe(signal) {
    const response = await httpClient.get('/auth/me', { signal });
    return unwrapData(response);
  },
};
