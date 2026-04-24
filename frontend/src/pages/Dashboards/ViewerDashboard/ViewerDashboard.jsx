import { Link } from 'react-router-dom';

import RiskDistributionChart from '../../../components/Charts/RiskDistributionChart';
import RiskTable from '../../../components/Dashboard/RiskTable';
import StatCard from '../../../components/UI/StatCard';
import { useDashboardData } from '../../../hooks/useDashboardData';
import './ViewerDashboard.css';

function ViewerDashboard() {
  const { summary, charts, latestResults, error } = useDashboardData();

  return (
    <div className="page">
      <section className="page__header">
        <div>
          <span className="page__eyebrow">Viewer Dashboard</span>
          <h1 className="page__title">Read-only fraud overview with clean risk visibility</h1>
          <p className="page__subtitle">
            Viewer access keeps the important insights visible while limiting operational changes. You can still upload
            data, inspect analytics, and review risk distribution across the latest processed dataset.
          </p>
        </div>
        <div className="page__actions">
          <Link className="btn" to="/risk-directory">
            View Risk Directory
          </Link>
          <Link className="btn-secondary" to="/analytics">
            Open Analytics
          </Link>
        </div>
      </section>

      {error ? <div className="status-chip status-chip--danger">{error}</div> : null}

      <section className="page-grid page-grid--4">
        <StatCard accent="var(--accent-blue)" description="Latest analyzed transactions." label="Transactions" value={summary?.total_transactions || 0} />
        <StatCard accent="var(--accent-red)" description="High-risk records highlighted in red." label="High Risk" value={summary?.high_risk_accounts || 0} />
        <StatCard accent="var(--accent-yellow)" description="Medium-risk records highlighted in yellow." label="Medium Risk" value={summary?.medium_risk_accounts || 0} />
        <StatCard accent="var(--accent-green)" description="Low-risk records highlighted in green." label="Low Risk" value={summary?.low_risk_accounts || 0} />
      </section>

      <section className="page-grid page-grid--2">
        <div className="glass-card">
          <h3 className="section-title">Traffic-Light Risk Mix</h3>
          <RiskDistributionChart distribution={charts?.risk_distribution} />
        </div>
        <div className="glass-card">
          <h3 className="section-title">Recent Records</h3>
          <RiskTable compact records={latestResults?.records?.slice(0, 6) || []} />
        </div>
      </section>
    </div>
  );
}

export default ViewerDashboard;
