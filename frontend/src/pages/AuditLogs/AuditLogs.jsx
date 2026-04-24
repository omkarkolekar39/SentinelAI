import { useEffect, useState } from 'react';

import { getAuditLogs, getAuditSummary } from '../../api/profileEndpoints';
import StatCard from '../../components/UI/StatCard';
import { formatDateTime } from '../../utils/formatters';
import './AuditLogs.css';

function AuditLogs() {
  const [logs, setLogs] = useState([]);
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([getAuditLogs(), getAuditSummary()])
      .then(([auditLogs, auditSummary]) => {
        setLogs(auditLogs);
        setSummary(auditSummary);
      })
      .catch((requestError) => setError(requestError.response?.data?.detail || 'Unable to load audit logs.'));
  }, []);

  return (
    <div className="page">
      <section className="page__header">
        <div>
          <span className="page__eyebrow">Audit Logs</span>
          <h1 className="page__title">Immutable action history for compliance and investigation traceability</h1>
          <p className="page__subtitle">Every login, user decision, dataset upload, and action execution can be surfaced here for compliance-style auditing.</p>
        </div>
      </section>

      {error ? <div className="status-chip status-chip--danger">{error}</div> : null}

      <section className="page-grid page-grid--4">
        <StatCard accent="var(--accent-blue)" description="Users currently stored in the database." label="Total Users" value={summary?.total_users || 0} />
        <StatCard accent="var(--accent-green)" description="Approved users with platform access." label="Approved Users" value={summary?.approved_users || 0} />
        <StatCard accent="var(--accent-yellow)" description="Total analyzed user records stored in audit context." label="Scored Users" value={summary?.total_scored_users || 0} />
        <StatCard accent="var(--accent-red)" description={`Latest activity: ${formatDateTime(summary?.latest_activity_at)}`} label="Audit Entries" value={summary?.total_audit_logs || 0} />
      </section>

      <section className="glass-card">
        <div className="audit-logs__meta">
          <span className="status-chip status-chip--neutral">{summary?.total_dataset_runs || 0} dataset runs recorded</span>
          <span className="status-chip status-chip--warning">{summary?.pending_users || 0} pending users</span>
          <span className="status-chip status-chip--success">Timezone: IST</span>
        </div>
        <table className="data-table">
          <thead>
            <tr>
              <th>User</th>
              <th>Action</th>
              <th>Resource</th>
              <th>IP</th>
              <th>Details</th>
              <th>Timestamp</th>
            </tr>
          </thead>
          <tbody>
            {logs.map((log) => (
              <tr key={log.id}>
                <td>{log.username}</td>
                <td>{log.action}</td>
                <td>{log.resource}</td>
                <td>{log.ip_address}</td>
                <td>{log.details || '--'}</td>
                <td>{formatDateTime(log.created_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}

export default AuditLogs;
