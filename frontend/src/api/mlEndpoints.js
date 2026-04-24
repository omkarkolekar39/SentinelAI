import apiClient from './axiosConfig';

export async function getDashboardSummary() {
  const response = await apiClient.get('/dashboard/summary');
  return response.data;
}

export async function getDashboardCharts() {
  const response = await apiClient.get('/dashboard/charts');
  return response.data;
}

export async function getRiskDirectoryData() {
  const response = await apiClient.get('/dashboard/risk-directory');
  return response.data;
}

export async function getLiveMonitoringData() {
  const response = await apiClient.get('/dashboard/live-monitoring');
  return response.data;
}

export async function getAlertsCenter() {
  const response = await apiClient.get('/dashboard/alerts-center');
  return response.data;
}

export async function getSystemHealth() {
  const response = await apiClient.get('/dashboard/system-health');
  return response.data;
}

export async function getExecutiveReport() {
  const response = await apiClient.get('/dashboard/reports/executive');
  return response.data;
}

export async function getDriftReport() {
  const response = await apiClient.get('/drift/check');
  return response.data;
}

export async function getGraphSummary() {
  const response = await apiClient.get('/graph/network-summary');
  return response.data;
}

export async function getSimulation(payload) {
  const response = await apiClient.post('/simulation/what-if', payload);
  return response.data;
}

export async function getModelRegistry() {
  const response = await apiClient.get('/models');
  return response.data;
}

export async function getJobs() {
  const response = await apiClient.get('/jobs');
  return response.data;
}

export async function getFeatureStoreRecord(accountId) {
  const response = await apiClient.get(`/feature-store/${accountId}`);
  return response.data;
}
