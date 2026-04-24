import { useEffect, useState } from 'react';

import { getAlertsCenter } from '../../api/mlEndpoints';
import RiskTable from '../../components/Dashboard/RiskTable';
import './AlertCenter.css';

function AlertCenter() {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getAlertsCenter()
      .then(setData)
      .catch((requestError) => setError(requestError.response?.data?.detail || 'Unable to load alert center.'));
  }, []);

  return (
    <div className="page">
      <section className="page__header">
        <div>
          <span className="page__eyebrow">Alert Center</span>
          <h1 className="page__title">Realtime high-risk alerts and notification feed in one place</h1>
          <p className="page__subtitle">
            This workspace combines system notifications with the highest-risk flagged accounts from the latest dataset
            so analysts and admins can act quickly.
          </p>
        </div>
      </section>

      {error ? <div className="status-chip status-chip--danger">{error}</div> : null}

      <section className="page-grid page-grid--2">
        <div className="glass-card">
          <h3 className="section-title">Notification Feed</h3>
          <div className="list-stack">
            {(data?.notifications || []).length ? (
              data.notifications.map((item) => (
                <div key={item.id} className="alert-center__notification">
                  <strong>{item.title}</strong>
                  <span>{item.message}</span>
                </div>
              ))
            ) : (
              <div className="empty-state">No notifications are available yet.</div>
            )}
          </div>
        </div>
        <div className="glass-card">
          <h3 className="section-title">Latest High-Risk Alerts</h3>
          <RiskTable compact records={data?.high_risk_alerts || []} />
        </div>
      </section>
    </div>
  );
}

export default AlertCenter;
