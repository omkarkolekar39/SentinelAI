import axios from 'axios';

import { clearSession, getSessionToken } from '../store/sessionStore';

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api/v1';

function getApiRootUrl() {
  return API_BASE_URL.replace(/\/api\/v1\/?$/, '');
}

export function getAlertsWebSocketUrl() {
  const root = import.meta.env.VITE_WS_BASE_URL || getApiRootUrl();
  return `${root.replace(/^http/, 'ws')}/ws/alerts`;
}

const apiClient = axios.create({
  baseURL: API_BASE_URL,
});

apiClient.interceptors.request.use((config) => {
  const token = getSessionToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      clearSession();
      window.dispatchEvent(new Event('sentinelai:session-expired'));
    }
    return Promise.reject(error);
  },
);

export default apiClient;
