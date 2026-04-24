import apiClient from './axiosConfig';

export async function previewDataset(file) {
  const formData = new FormData();
  formData.append('file', file);
  const response = await apiClient.post('/pipeline/preview', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
}

export async function uploadDataset({
  file,
  highThreshold,
  mediumThreshold,
  forceRetrain = false,
  includeExplanations = true,
  onUploadProgress,
}) {
  const formData = new FormData();
  formData.append('file', file);
  const response = await apiClient.post('/pipeline/upload', formData, {
    params: {
      force_retrain: forceRetrain,
      include_explanations: includeExplanations,
      high_threshold: highThreshold,
      medium_threshold: mediumThreshold,
      filename: file.name,
    },
    headers: {
      'Content-Type': 'multipart/form-data',
    },
    onUploadProgress,
  });
  return response.data;
}

export async function appendDatasetRows({
  csvText,
  filename,
  highThreshold,
  mediumThreshold,
  includeExplanations = true,
}) {
  const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8' });
  const file = new File([blob], filename, { type: 'text/csv' });
  const formData = new FormData();
  formData.append('file', file);
  const response = await apiClient.post('/pipeline/append', formData, {
    params: {
      include_explanations: includeExplanations,
      high_threshold: highThreshold,
      medium_threshold: mediumThreshold,
    },
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
}

export async function getLatestResults() {
  const response = await apiClient.get('/pipeline/latest-results');
  return response.data;
}

export async function retrainDataset(file) {
  const formData = new FormData();
  formData.append('file', file);
  const response = await apiClient.post('/pipeline/retrain', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
}

export async function getDatasetHistory() {
  const response = await apiClient.get('/pipeline/history');
  return response.data;
}

export async function getDatasetHistoryDetail(datasetId) {
  const response = await apiClient.get(`/pipeline/history/${datasetId}`);
  return response.data;
}
