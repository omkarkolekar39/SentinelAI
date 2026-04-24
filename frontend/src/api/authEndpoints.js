import apiClient from './axiosConfig';

export async function loginRequest(payload) {
  const response = await apiClient.post('/auth/login', payload);
  return response.data;
}

export async function registerRequest(payload) {
  const response = await apiClient.post('/auth/register', payload);
  return response.data;
}

export async function getCurrentUser() {
  const response = await apiClient.get('/auth/me');
  return response.data;
}

export async function changePasswordRequest(payload) {
  const response = await apiClient.post('/auth/change-password', payload);
  return response.data;
}
