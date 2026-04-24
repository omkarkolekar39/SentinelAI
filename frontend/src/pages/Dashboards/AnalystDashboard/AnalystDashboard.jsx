import { Link } from 'react-router-dom';

import AutoencoderChart from '../../../components/Charts/AutoencoderChart';
import IsolationForestChart from '../../../components/Charts/IsolationForestChart';
import RiskDistributionChart from '../../../components/Charts/RiskDistributionChart';
import StatCard from '../../../components/UI/StatCard';
import { useDashboardData } from '../../../hooks/useDashboardData';
import './AnalystDashboard.css';

function AnalystDashboard() {
  const { summary, charts, latestResults, drift, error } = useDashboardData();

  return (
    <div className="page">
      <section className="page__header">
        <div>
          <span className="page__eyebrow">Analyst Dashboard</span>
          <h1 className="page__title">Operational fraud analytics with upload, scoring, and investigation context</h1>
          <p className="page__subtitle">
            Upload datasets, tune thresholds, inspect anomalies, and move into Customer 360 or Action Center based on
            high-risk signals from the hybrid Autoencoder and Isolation Forest pipeline.
          </p>
        </div>
        <div className="page__actions">
          <Link className="btn" to="/data-ingestion">
            Upload CSV
          </Link>
          <Link className="btn-secondary" to="/customer-360">
            Open Customer 360
          </Link>
        </div>
      </section>

      {error ? <div className="status-chip status-chip--danger">{error}</div> : null}

      <section className="page-grid page-grid--4">
        <StatCard accent="var(--accent-blue)" description="Total records in the latest scored dataset." label="Transactions" value={summary?.total_transactions || 0} />
        <StatCard accent="var(--accent-red)" description="Users at or above the high threshold." label="High Risk" value={summary?.high_risk_accounts || 0} />
        <StatCard accent="var(--accent-yellow)" description="Users in the caution zone." label="Medium Risk" value={summary?.medium_risk_accounts || 0} />
        <StatCard accent="var(--accent-green)" description={`Drift score ${drift?.drift_score || 0}`} label="Low Risk" value={summary?.low_risk_accounts || 0} />
      </section>

      <section className="page-grid page-grid--2">
        <div className="glass-card">
          <h3 className="section-title">Risk Distribution</h3>
          <RiskDistributionChart distribution={charts?.risk_distribution} />
        </div>
        <div className="glass-card">
          <h3 className="section-title">Model Diagnostics</h3>
          <IsolationForestChart diagnostics={charts?.diagnostics} />
        </div>
      </section>

      <section className="glass-card">
        <h3 className="section-title">Recent Risk Timeline</h3>
        <AutoencoderChart timeline={charts?.risk_timeline} />
      </section>

      <section className="glass-card">
        <h3 className="section-title">Analyst Notes</h3>
        <p className="section-copy">
          Latest dataset ID: {latestResults?.dataset_id || 'Not available'} • Thresholds can be changed during upload to
          immediately reshape the high, medium, and low-risk bands across the whole uploaded dataset.
        </p>
      </section>
    </div>
  );
}

export default AnalystDashboard;
