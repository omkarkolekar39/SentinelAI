import { useEffect, useState } from 'react';

import { getSystemHealth } from '../../api/mlEndpoints';
import StatCard from '../../components/UI/StatCard';
import './SystemHealth.css';

function SystemHealth() {
  const [health, setHealth] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getSystemHealth()
      .then(setHealth)
      .catch((requestError) => setError(requestError.response?.data?.detail || 'Unable to load system health.'));
  }, []);

  return (
    <div className="page">
      <section className="page__header">
        <div>
          <span className="page__eyebrow">System Health</span>
          <h1 className="page__title">Backend connectivity, realtime status, dataset counts, and platform readiness</h1>
          <p className="page__subtitle">
            Use this page to verify whether the backend is healthy, the database is reachable, and live dashboard
            connections are active.
          </p>
        </div>
      </section>

      {error ? <div className="status-chip status-chip--danger">{error}</div> : null}

      <section className="page-grid page-grid--4">
        <StatCard accent="var(--accent-green)" description="Overall backend service state." label="Status" value={health?.status || '--'} />
        <StatCard accent="var(--accent-blue)" description="Database connectivity health." label="Database" value={health?.database || '--'} />
        <StatCard accent="var(--accent-yellow)" description="Stored dataset runs available for review." label="Dataset Runs" value={health?.dataset_runs || 0} />
        <StatCard accent="var(--accent-red)" description="Current websocket or live connections." label="Realtime Connections" value={health?.active_realtime_connections || 0} />
      </section>

      <section className="glass-card system-health__panel">
        <h3 className="section-title">Operational Snapshot</h3>
        <div className="system-health__list">
          <div className="system-health__item">
            <strong>Latest Dataset</strong>
            <span>{health?.latest_dataset_id || 'No dataset processed yet'}</span>
          </div>
          <div className="system-health__item">
            <strong>Stored Transactions</strong>
            <span>{health?.stored_transactions || 0}</span>
          </div>
        </div>
      </section>
    </div>
  );
}

export default SystemHealth;
