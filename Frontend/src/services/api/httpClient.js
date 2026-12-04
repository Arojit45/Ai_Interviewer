import axios from 'axios';
import { getAuthToken } from '../../store/sessionRecovery';
import { generateIdempotencyKey } from '../../utils/formatters';

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1';

let unauthorizedHandler = null;

export function registerUnauthorizedHandler(handler) {
  unauthorizedHandler = handler;
  return () => {
    if (unauthorizedHandler === handler) {
      unauthorizedHandler = null;
    }
  };
}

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
  const token = getAuthToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  if (!config.headers['X-Correlation-Id']) {
    config.headers['X-Correlation-Id'] = generateIdempotencyKey();
  }
  return config;
});

function toUserFriendlyErrorMessage(status, data) {
  if (status >= 500) {
    return "We're having trouble completing that right now. Please try again in a moment.";
  }
  if (status === 401) {
    return data?.message || 'Your session has expired. Please log in again.';
  }
  if (status === 403) {
    return "You don't have permission to access this interview.";
  }
  if (status === 404) {
    return "We couldn't find the requested interview or record.";
  }
  if (status === 429) {
    return "You're making requests too quickly. Please wait a moment and try again.";
  }
  if (status === 400 || status === 409) {
    return data?.message || 'Please check your input and try again.';
  }
  return 'Something went wrong. Please try again.';
}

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
            ? 'This is taking longer than expected. Please try again.'
            : 'Unable to connect right now. Please check your internet connection and try again.',
          status: 0,
          code: isTimeout ? 'REQUEST_TIMEOUT' : 'NETWORK_ERROR',
          isNetworkError: true,
        })
      );
    }

    const { status, data } = error.response;
    const requestUrl = error.config?.url || '';
    const isAuthEndpoint =
      requestUrl.includes('/auth/login') || requestUrl.includes('/auth/register');

    if (status === 401 && !isAuthEndpoint && unauthorizedHandler) {
      unauthorizedHandler();
    }

    return Promise.reject(
      new ApiClientError({
        message: toUserFriendlyErrorMessage(status, data),
        status,
        code: data?.code || 'REQUEST_ERROR',
        fieldErrors: status >= 500 ? [] : Array.isArray(data?.fieldErrors) ? data.fieldErrors : [],
        isNetworkError: false,
      })
    );
  }
);

export function unwrapData(response) {
  return response?.data?.data;
}
