import apiClient from './axiosConfig';

export async function getCustomerProfile(accountId) {
  const response = await apiClient.get(`/customers/${accountId}`);
  return response.data;
}

export async function getCustomerHistory(accountId) {
  const response = await apiClient.get(`/customers/${accountId}/history`);
  return response.data;
}

export async function executeAction(payload) {
  const response = await apiClient.post('/actions/execute', payload);
  return response.data;
}

export async function getActionHistory() {
  const response = await apiClient.get('/actions/history');
  return response.data;
}
