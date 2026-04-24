import { useEffect, useState } from 'react';

import { getActionHistory } from '../../api/actionEndpoints';
import { getRiskDirectoryData } from '../../api/mlEndpoints';
import { formatDateTime } from '../../utils/formatters';
import './CaseManagement.css';

function CaseManagement() {
  const [directory, setDirectory] = useState({ high_risk: [] });
  const [history, setHistory] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([getRiskDirectoryData(), getActionHistory()])
      .then(([directoryResponse, historyResponse]) => {
        setDirectory(directoryResponse);
        setHistory(historyResponse);
      })
      .catch((requestError) => setError(requestError.response?.data?.detail || 'Unable to load case management data.'));
  }, []);

  return (
    <div className="page">
      <section className="page__header">
        <div>
          <span className="page__eyebrow">Case Management</span>
          <h1 className="page__title">A clean queue for risky accounts and the actions already taken against them</h1>
          <p className="page__subtitle">High-risk users can be treated as active cases while remediation history helps investigators keep context across follow-up work.</p>
        </div>
      </section>

      {error ? <div className="status-chip status-chip--danger">{error}</div> : null}

      <section className="page-grid page-grid--2">
        <div className="glass-card">
          <h3 className="section-title">High-Risk Queue</h3>
          <div className="list-stack">
            {directory.high_risk?.slice(0, 10).map((item) => (
              <div key={item.account_id} className="case-management__card">
                <strong>{item.account_id}</strong>
                <span>{item.transaction_id}</span>
                <span>{item.risk_score.toFixed(2)} risk score</span>
              </div>
            ))}
          </div>
        </div>
        <div className="glass-card">
          <h3 className="section-title">Recent Actions</h3>
          <div className="list-stack">
            {history.slice(0, 10).map((item) => (
              <div key={item.id} className="case-management__card">
                <strong>{item.action_type}</strong>
                <span>{item.account_id}</span>
                <span>{formatDateTime(item.created_at)}</span>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}

export default CaseManagement;
