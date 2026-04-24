import { useEffect, useState } from 'react';

import { getPendingUsers, reviewPendingUser } from '../../api/adminEndpoints';
import { formatDateTime } from '../../utils/formatters';
import './AdminApprovals.css';

function AdminApprovals() {
  const [users, setUsers] = useState([]);
  const [error, setError] = useState('');

  async function load() {
    const response = await getPendingUsers();
    setUsers(response);
  }

  useEffect(() => {
    load().catch((requestError) => setError(requestError.response?.data?.detail || 'Unable to load pending users.'));
  }, []);

  async function handleDecision(userId, action) {
    try {
      await reviewPendingUser(userId, action);
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.detail || 'Unable to apply admin decision.');
    }
  }

  return (
    <div className="page">
      <section className="page__header">
        <div>
          <span className="page__eyebrow">Admin Approvals</span>
          <h1 className="page__title">Approve or reject pending analyst requests from one focused queue</h1>
          <p className="page__subtitle">Rejecting an analyst request keeps the user active as a viewer, matching the backend approval policy.</p>
        </div>
      </section>

      {error ? <div className="status-chip status-chip--danger">{error}</div> : null}

      <section className="glass-card">
        <div className="list-stack">
          {users.length ? (
            users.map((user) => (
              <div key={user.id} className="admin-approvals__card">
                <div>
                  <strong>{user.username}</strong>
                  <p>Requested on {formatDateTime(user.created_at)}</p>
                </div>
                <div className="action-row">
                  <button className="btn-secondary" onClick={() => handleDecision(user.id, 'approve')} type="button">
                    Approve
                  </button>
                  <button className="btn-danger" onClick={() => handleDecision(user.id, 'reject')} type="button">
                    Reject to Viewer
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="empty-state">No pending analyst requests right now.</div>
          )}
        </div>
      </section>
    </div>
  );
}

export default AdminApprovals;
