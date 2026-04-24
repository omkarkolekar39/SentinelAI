import { useEffect, useState } from 'react';

import { changePasswordRequest } from '../../api/authEndpoints';
import { getFeatureManifest } from '../../api/profileEndpoints';
import { useAuth } from '../../hooks/useAuth';
import { useNotifications } from '../../hooks/useNotifications';
import { formatDateTime } from '../../utils/formatters';
import './Profile.css';

function Profile() {
  const { user } = useAuth();
  const { notifications } = useNotifications();
  const [manifest, setManifest] = useState(null);
  const [passwordForm, setPasswordForm] = useState({
    current_password: '',
    new_password: '',
    confirm_password: '',
  });
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    getFeatureManifest()
      .then(setManifest)
      .catch(() => setManifest(null));
  }, []);

  async function handlePasswordSubmit(event) {
    event.preventDefault();
    setStatus('');
    setError('');

    if (passwordForm.new_password !== passwordForm.confirm_password) {
      setError('New password and confirm password must match.');
      return;
    }

    try {
      const response = await changePasswordRequest({
        current_password: passwordForm.current_password,
        new_password: passwordForm.new_password,
      });
      setStatus(response.message || 'Password updated successfully.');
      setPasswordForm({
        current_password: '',
        new_password: '',
        confirm_password: '',
      });
    } catch (requestError) {
      setError(requestError.response?.data?.detail || 'Unable to update password.');
    }
  }

  return (
    <div className="page">
      <section className="page__header">
        <div>
          <span className="page__eyebrow">Profile</span>
          <h1 className="page__title">Role details, security context, and personal notification feed</h1>
          <p className="page__subtitle">Use this page to confirm your role, review incoming alerts, and see what parts of the platform are currently enabled.</p>
        </div>
      </section>

      <section className="page-grid page-grid--2">
        <div className="glass-card">
          <h3 className="section-title">Account Details</h3>
          <div className="list-stack">
            <p className="section-copy">Username: {user?.username || '--'}</p>
            <p className="section-copy">Role: {user?.role || '--'}</p>
            <p className="section-copy">Approval Status: {user?.approval_status || 'approved'}</p>
          </div>
        </div>
        <form className="glass-card profile__password-card" onSubmit={handlePasswordSubmit}>
          <h3 className="section-title">Change Password</h3>
          <div className="list-stack">
            <input
              className="input-field"
              onChange={(event) => setPasswordForm((previous) => ({ ...previous, current_password: event.target.value }))}
              placeholder="Current password"
              type="password"
              value={passwordForm.current_password}
            />
            <input
              className="input-field"
              onChange={(event) => setPasswordForm((previous) => ({ ...previous, new_password: event.target.value }))}
              placeholder="New password"
              type="password"
              value={passwordForm.new_password}
            />
            <input
              className="input-field"
              onChange={(event) => setPasswordForm((previous) => ({ ...previous, confirm_password: event.target.value }))}
              placeholder="Confirm new password"
              type="password"
              value={passwordForm.confirm_password}
            />
            {status ? <div className="status-chip status-chip--success">{status}</div> : null}
            {error ? <div className="status-chip status-chip--danger">{error}</div> : null}
            <button className="btn" type="submit">
              Update Password
            </button>
          </div>
        </form>
      </section>

      <section className="page-grid page-grid--2">
        <div className="glass-card">
          <h3 className="section-title">Notifications</h3>
          <div className="list-stack">
            {notifications.slice(0, 6).map((item) => (
              <div key={item.id} className="profile__notification">
                <strong>{item.title}</strong>
                <span>{item.message}</span>
                <span>{formatDateTime(item.created_at)}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="glass-card">
          <h3 className="section-title">Security Notes</h3>
          <div className="list-stack">
            <p className="section-copy">Use a password that is different from your previous one.</p>
            <p className="section-copy">The password update is logged in audit history for compliance traceability.</p>
            <p className="section-copy">All timestamps shown in this workspace use Indian Standard Time.</p>
          </div>
        </div>
      </section>

      <section className="glass-card">
        <h3 className="section-title">Platform Feature Manifest</h3>
        <div className="page-grid page-grid--3">
          {Object.entries(manifest?.categories || {}).map(([category, features]) => (
            <div key={category} className="profile__manifest-block">
              <strong>{category.replace(/_/g, ' ')}</strong>
              <div className="pill-list">
                {features.map((feature) => (
                  <span key={feature} className="status-chip status-chip--neutral">
                    {feature}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

export default Profile;
