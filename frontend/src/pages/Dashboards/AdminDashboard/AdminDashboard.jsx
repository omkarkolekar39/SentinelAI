import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import { getPendingUsers } from '../../../api/adminEndpoints';
import RiskDistributionChart from '../../../components/Charts/RiskDistributionChart';
import RiskTable from '../../../components/Dashboard/RiskTable';
import StatCard from '../../../components/UI/StatCard';
import { useDashboardData } from '../../../hooks/useDashboardData';
import { formatScore } from '../../../utils/formatters';
import './AdminDashboard.css';

function AdminDashboard() {
  const { summary, charts, latestResults, liveMonitoring, isLoading, error } = useDashboardData();
  const [pendingUsers, setPendingUsers] = useState([]);

  useEffect(() => {
    getPendingUsers()
      .then(setPendingUsers)
      .catch(() => setPendingUsers([]));
  }, []);

  return (
    <div className="page">
      <section className="page__header">
        <div>
          <span className="page__eyebrow">Admin Dashboard</span>
          <h1 className="page__title">Full platform control, analyst approvals, and risk governance</h1>
          <p className="page__subtitle">
            Manage thresholds, review user approval requests, monitor live fraud movement, and oversee the end-to-end
            fraud detection pipeline across ingestion, scoring, explainability, and actions.
          </p>
        </div>
        <div className="page__actions">
          <Link className="btn" to="/admin-approvals">
            Review Approvals
          </Link>
          <Link className="btn-secondary" to="/data-ingestion">
            Upload New Dataset
          </Link>
        </div>
      </section>

      {error ? <div className="status-chip status-chip--danger">{error}</div> : null}

      <section className="page-grid page-grid--4">
        <StatCard accent="var(--accent-red)" description="Accounts above the high-risk threshold." label="High Risk Accounts" value={summary?.high_risk_accounts || 0} />
        <StatCard accent="var(--accent-yellow)" description={`Thresholds: H ${formatScore(summary?.high_threshold || 0)} / M ${formatScore(summary?.medium_threshold || 0)}`} label="Average Risk Score" value={summary?.average_risk_score || 0} />
        <StatCard accent="var(--accent-green)" description="Live anomalies requiring review or remediation." label="Anomalies Detected" value={summary?.anomalies_detected || 0} />
        <StatCard accent="var(--accent-blue)" description="Pending analyst role requests waiting for admin decision." label="Pending Approvals" value={pendingUsers.length} />
      </section>

      <section className="page-grid page-grid--2">
        <div className="glass-card">
          <h3 className="section-title">Risk Distribution</h3>
          <RiskDistributionChart distribution={charts?.risk_distribution} />
        </div>
        <div className="glass-card">
          <h3 className="section-title">Live Status</h3>
          <div className="list-stack">
            <div className={`status-chip ${liveMonitoring?.is_stream_active ? 'status-chip--success' : 'status-chip--warning'}`}>
              {liveMonitoring?.is_stream_active ? 'Realtime monitoring active' : 'Waiting for scored records'}
            </div>
            <p className="section-copy">Model version: {summary?.active_model_version || 'Not trained yet'}</p>
            <p className="section-copy">Latest training job: {summary?.latest_training_job || 'No retraining queued'}</p>
            <p className="section-copy">Drift detected: {summary?.drift_detected ? 'Yes' : 'No'}</p>
            <Link className="btn-ghost" to="/live-monitoring">
              Open Live Monitoring
            </Link>
          </div>
        </div>
      </section>

      <section className="glass-card">
        <h3 className="section-title">Top Recent Scored Records</h3>
        {isLoading ? <div className="empty-state">Loading dashboard records...</div> : <RiskTable compact records={latestResults?.records?.slice(0, 8) || []} />}
      </section>
    </div>
  );
}

export default AdminDashboard;
