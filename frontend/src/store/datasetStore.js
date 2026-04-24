const DATASET_KEY = 'sentinelai.dataset';

export function getStoredDatasetSummary() {
  try {
    const raw = localStorage.getItem(DATASET_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setStoredDatasetSummary(summary) {
  localStorage.setItem(DATASET_KEY, JSON.stringify(summary));
  window.dispatchEvent(new Event('sentinelai:dataset-updated'));
}

export function clearStoredDatasetSummary() {
  localStorage.removeItem(DATASET_KEY);
  window.dispatchEvent(new Event('sentinelai:dataset-updated'));
}
