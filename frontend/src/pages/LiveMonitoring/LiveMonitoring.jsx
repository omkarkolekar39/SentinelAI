import { useEffect, useEffectEvent, useState } from 'react';

import { getLiveMonitoringData } from '../../api/mlEndpoints';
import RiskTable from '../../components/Dashboard/RiskTable';
import StatCard from '../../components/UI/StatCard';
import { useNotifications } from '../../hooks/useNotifications';
import { useWebsocket } from '../../hooks/useWebsocket';
import { formatDateTime } from '../../utils/formatters';
import './LiveMonitoring.css';

function LiveMonitoring() {
  const [liveData, setLiveData] = useState(null);
  const [feed, setFeed] = useState([]);
  const [error, setError] = useState('');
  const { notifications } = useNotifications();

  async function loadMonitoring() {
    try {
      const response = await getLiveMonitoringData();
      setLiveData(response);
      setFeed((previous) => {
        if (!response.dataset_id || response.dataset_id !== previous[0]?.dataset_id) {
          return (response.latest_transactions || []).map((item) => ({ ...item, dataset_id: response.dataset_id }));
        }

        const nextItems = [...previous];
        for (const item of response.stream_batch || []) {
          const exists = nextItems.some(
            (entry) =>
              entry.account_id === item.account_id &&
              entry.transaction_id === item.transaction_id &&
              entry.dataset_id === response.dataset_id,
          );
          if (!exists) {
            nextItems.push({ ...item, dataset_id: response.dataset_id });
          }
        }
        return nextItems.slice(-18);
      });
    } catch (requestError) {
      setError(requestError.response?.data?.detail || 'Unable to load live monitoring.');
    }
  }

  const syncMonitoring = useEffectEvent(loadMonitoring);

  useEffect(() => {
    syncMonitoring();
    const interval = setInterval(() => {
      syncMonitoring();
    }, 2500);

    const handleDatasetRefresh = () => {
      syncMonitoring();
    };

    window.addEventListener('sentinelai:dataset-updated', handleDatasetRefresh);

    return () => {
      clearInterval(interval);
      window.removeEventListener('sentinelai:dataset-updated', handleDatasetRefresh);
    };
  }, []);

  useWebsocket(() => {
    syncMonitoring();
  }, true);

  const newestRecord = feed[feed.length - 1] || null;

  return (
    <div className="page">
      <section className="page__header">
        <div>
          <span className="page__eyebrow">Live Monitoring</span>
          <h1 className="page__title">Realtime alert stream, latest transactions, and risk movement visibility</h1>
          <p className="page__subtitle">The stream now reveals scored records progressively, so each new analysed entry arrives one-by-one and refreshes automatically when a new dataset is processed.</p>
        </div>
      </section>

      {error ? <div className="status-chip status-chip--danger">{error}</div> : null}

      <section className="page-grid page-grid--4">
        <StatCard accent="var(--accent-blue)" description="Total records in the current streamed dataset." label="Records" value={liveData?.totals?.records || 0} />
        <StatCard accent="var(--accent-red)" description="High-risk users currently visible in the latest dataset." label="High Risk" value={liveData?.totals?.high_risk || 0} />
        <StatCard accent="var(--accent-yellow)" description="Records already revealed into the live stream." label="Visible Now" value={liveData?.visible_count || 0} />
        <StatCard accent="var(--accent-green)" description={`Model ${liveData?.model_version || '--'}`} label="Low Risk" value={liveData?.totals?.low_risk || 0} />
      </section>

      <section className="page-grid page-grid--2">
        <div className="glass-card">
          <h3 className="section-title">Live Status</h3>
          <div className="list-stack">
            <div className={`status-chip ${liveData?.is_stream_active ? 'status-chip--success' : 'status-chip--warning'}`}>
              {liveData?.is_stream_active ? 'Stream Active' : 'Waiting for new alerts'}
            </div>
            <p className="section-copy">Dataset ID: {liveData?.dataset_id || '--'}</p>
            <p className="section-copy">Model Version: {liveData?.model_version || '--'}</p>
            <p className="section-copy">Latest stream update: {newestRecord ? `${newestRecord.account_id} / ${newestRecord.transaction_id}` : 'No records revealed yet'}</p>
          </div>
        </div>
        <div className="glass-card">
          <h3 className="section-title">Realtime Alerts</h3>
          <div className="list-stack">
            {notifications.slice(0, 6).map((item) => (
              <div key={item.id} className="live-monitoring__alert">
                <strong>{item.title}</strong>
                <span>{item.message}</span>
                <small>{formatDateTime(item.created_at)}</small>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="page-grid page-grid--2">
        <div className="glass-card">
          <h3 className="section-title">Newest Record Entering The Stream</h3>
          {newestRecord ? (
            <div className="live-monitoring__spotlight">
              <strong>{newestRecord.account_id}</strong>
              <span>{newestRecord.transaction_id}</span>
              <div className="live-monitoring__spotlight-metrics">
                <span>Risk Score: {Number(newestRecord.risk_score || 0).toFixed(2)}/100</span>
                <span>AE Loss: {Number(newestRecord.ae_loss || 0).toFixed(4)}</span>
                <span>IF Score: {Number(newestRecord.if_score || 0).toFixed(4)}</span>
              </div>
              <div className={`risk-chip risk-chip--${newestRecord.risk_category === 'High Risk' ? 'high' : newestRecord.risk_category === 'Medium Risk' ? 'medium' : 'low'}`}>
                {newestRecord.risk_category}
              </div>
            </div>
          ) : (
            <div className="empty-state">Waiting for the next analysed record.</div>
          )}
        </div>
        <div className="glass-card">
          <h3 className="section-title">Kafka / Stream Events</h3>
          <div className="list-stack">
            {(liveData?.recent_events || []).slice().reverse().map((event, index) => (
              <div key={`${event.dataset_id || 'event'}-${index}`} className="live-monitoring__event">
                <strong>{event.event || 'fraud_alert'}</strong>
                <span>{event.payload?.account_id || '--'} / {event.payload?.transaction_id || '--'}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="glass-card">
        <h3 className="section-title">Latest Transactions</h3>
        <RiskTable records={feed.length ? feed : liveData?.latest_transactions || []} />
      </section>
    </div>
  );
}

export default LiveMonitoring;
