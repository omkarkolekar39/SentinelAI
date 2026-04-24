import apiClient from './axiosConfig';

export async function getPendingUsers() {
  const response = await apiClient.get('/auth/users/pending');
  return response.data;
}

export async function reviewPendingUser(userId, action) {
  const response = await apiClient.post(`/auth/users/${userId}/decision`, { action });
  return response.data;
}
