import axios from 'axios';
import { getCandidateId } from '../../store/sessionRecovery';
import { generateIdempotencyKey } from '../../utils/formatters';

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1';

export class ApiClientError extends Error {
  constructor({ message, status = 0, code = 'UNKNOWN_ERROR', fieldErrors = [], isNetworkError = false }) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
    this.isNetworkError = isNetworkError;
  }
}

export const httpClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

httpClient.interceptors.request.use((config) => {
  config.headers = config.headers || {};
  config.headers['X-Candidate-Id'] = getCandidateId();
  if (!config.headers['X-Correlation-Id']) {
    config.headers['X-Correlation-Id'] = generateIdempotencyKey();
  }
  return config;
});

httpClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (axios.isCancel(error)) {
      return Promise.reject(error);
    }

    if (!error.response) {
      const isTimeout = error.code === 'ECONNABORTED';
      return Promise.reject(
        new ApiClientError({
          message: isTimeout
            ? 'The server took too long to respond. Please try again.'
            : 'Unable to reach the interview backend server. Check that the backend is running.',
          status: 0,
          code: isTimeout ? 'REQUEST_TIMEOUT' : 'NETWORK_ERROR',
          isNetworkError: true,
        })
      );
    }

    const { status, data } = error.response;
    const apiMessage =
      data?.message ||
      (status === 401
        ? 'Candidate identity is missing or invalid.'
        : status === 403
          ? 'You do not have access to this interview session.'
          : status === 429
            ? 'Too many requests. Please wait a moment and retry.'
            : `Request failed with status ${status}`);

    return Promise.reject(
      new ApiClientError({
        message: apiMessage,
        status,
        code: data?.code || `HTTP_${status}`,
        fieldErrors: Array.isArray(data?.fieldErrors) ? data.fieldErrors : [],
        isNetworkError: false,
      })
    );
  }
);

export function unwrapData(response) {
  return response?.data?.data;
}
