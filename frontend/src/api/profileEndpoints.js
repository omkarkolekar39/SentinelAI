import apiClient from './axiosConfig';

export async function getNotifications() {
  const response = await apiClient.get('/notifications');
  return response.data;
}

export async function markAllNotificationsRead() {
  const response = await apiClient.post('/notifications/mark-all-read');
  return response.data;
}

export async function deleteAllNotifications() {
  const response = await apiClient.delete('/notifications');
  return response.data;
}

export async function getAuditLogs() {
  const response = await apiClient.get('/audit');
  return response.data;
}

export async function getAuditSummary() {
  const response = await apiClient.get('/audit/summary');
  return response.data;
}

export async function getFeatureManifest() {
  const response = await apiClient.get('/features/manifest');
  return response.data;
}
