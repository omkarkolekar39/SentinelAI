import { useEffect, useState } from 'react';

import { getLatestResults } from '../api/dataEndpoints';
import { getDashboardCharts, getDashboardSummary, getDriftReport, getLiveMonitoringData } from '../api/mlEndpoints';

const initialState = {
  summary: null,
  charts: null,
  latestResults: null,
  liveMonitoring: null,
  drift: null,
  isLoading: true,
  error: '',
};

export function useDashboardData() {
  const [state, setState] = useState(initialState);

  async function load() {
    try {
      setState((previous) => ({ ...previous, isLoading: true, error: '' }));
      const [summary, charts, latestResults, drift, liveMonitoring] = await Promise.all([
        getDashboardSummary(),
        getDashboardCharts(),
        getLatestResults(),
        getDriftReport(),
        getLiveMonitoringData(),
      ]);
      setState({
        summary,
        charts,
        latestResults,
        liveMonitoring,
        drift,
        isLoading: false,
        error: '',
      });
    } catch (error) {
      setState((previous) => ({
        ...previous,
        isLoading: false,
        error: error.response?.data?.detail || error.message || 'Unable to load dashboard data.',
      }));
    }
  }

  useEffect(() => {
    load();
    const handleDatasetRefresh = () => {
      load();
    };

    const interval = setInterval(() => {
      load();
    }, 15000);

    window.addEventListener('sentinelai:dataset-updated', handleDatasetRefresh);

    return () => {
      clearInterval(interval);
      window.removeEventListener('sentinelai:dataset-updated', handleDatasetRefresh);
    };
  }, []);

  return {
    ...state,
    reload: load,
  };
}
