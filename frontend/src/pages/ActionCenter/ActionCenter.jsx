import { useEffect, useEffectEvent, useMemo, useState } from 'react';

import { executeAction, getActionHistory } from '../../api/actionEndpoints';
import { getLatestResults } from '../../api/dataEndpoints';
import AppIcon from '../../components/UI/AppIcon';
import { formatDateTime } from '../../utils/formatters';
import './ActionCenter.css';

const riskBandActions = {
  'High Risk': [
    { value: 'block_account', label: 'Block Account', description: 'Immediately stop further activity on the account.' },
    { value: 'send_alert_message', label: 'Send Alert Message', description: 'Push an urgent warning to the customer and fraud team.' },
    { value: 'freeze_card', label: 'Freeze Card', description: 'Temporarily suspend card usage while analysts investigate.' },
    { value: 'manual_review', label: 'Manual Review', description: 'Escalate the record into an analyst investigation queue.' },
  ],
  'Medium Risk': [
    { value: 'send_alert_message', label: 'Send Alert Message', description: 'Notify the customer and monitoring desk.' },
    { value: 'decrease_credit_limit', label: 'Decrease Credit Limit', description: 'Reduce exposure while the account is monitored.' },
    { value: 'manual_review', label: 'Manual Review', description: 'Queue the account for a targeted analyst review.' },
  ],
  'Low Risk': [
    { value: 'offer_premium_rewards', label: 'Offer Premium Rewards', description: 'Reward healthy behavior with premium loyalty perks.' },
    { value: 'send_promotional_offer', label: 'Send Offers', description: 'Deliver marketing or engagement offers to the account.' },
    { value: 'increase_credit_limit', label: 'Increase Credit Limit', description: 'Recommend a safe credit-line increase.' },
  ],
};

function ActionCenter() {
  const [records, setRecords] = useState([]);
  const [history, setHistory] = useState([]);
  const [form, setForm] = useState({ account_id: '', action_type: 'block_account', notes: '' });
  const [accountQuery, setAccountQuery] = useState('');
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  async function load() {
    const [latestResults, actionHistory] = await Promise.all([getLatestResults(), getActionHistory()]);
    setRecords(latestResults.records || []);
    setHistory(actionHistory || []);
    if (!form.account_id && latestResults.records?.[0]) {
      setForm((previous) => ({ ...previous, account_id: latestResults.records[0].account_id }));
      setAccountQuery(latestResults.records[0].account_id);
    }
  }

  const syncActionCenter = useEffectEvent(load);

  useEffect(() => {
    async function loadActionCenter() {
      try {
        await syncActionCenter();
      } catch (requestError) {
        setError(requestError.response?.data?.detail || 'Unable to load action center.');
      }
    }

    loadActionCenter();
  }, []);

  const selectedRecord = useMemo(
    () => records.find((item) => item.account_id === form.account_id) || null,
    [form.account_id, records],
  );

  const selectedBand = selectedRecord?.risk_category || 'High Risk';
  const availableActions = riskBandActions[selectedBand] || riskBandActions['High Risk'];

  useEffect(() => {
    if (!availableActions.some((action) => action.value === form.action_type)) {
      setForm((previous) => ({
        ...previous,
        action_type: availableActions[0]?.value || 'block_account',
      }));
    }
  }, [availableActions, form.action_type]);

  const accountMatches = useMemo(() => {
    const query = accountQuery.trim().toLowerCase();
    if (!query) {
      return records.slice(0, 8);
    }
    return records
      .filter(
        (item) =>
          item.account_id.toLowerCase().includes(query) ||
          item.transaction_id.toLowerCase().includes(query),
      )
      .slice(0, 8);
  }, [accountQuery, records]);

  async function handleSubmit(event) {
    event.preventDefault();
    setStatus('');
    setError('');
    try {
      await executeAction(form);
      setStatus('Action executed successfully.');
      setForm((previous) => ({ ...previous, notes: '' }));
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.detail || 'Unable to execute action.');
    }
  }

  return (
    <div className="page">
      <section className="page__header">
        <div>
          <span className="page__eyebrow">Action Center</span>
          <h1 className="page__title">Search an account quickly and trigger remediation without browsing a long selector</h1>
          <p className="page__subtitle">Block accounts, trigger alerts, or add remediation notes against specific accounts from the latest dataset.</p>
        </div>
      </section>

      <section className="page-grid page-grid--2">
        <form className="glass-card action-center__form" onSubmit={handleSubmit}>
          <h3 className="section-title">Execute Action</h3>
          <div className="action-center__band-chip-row">
            <span className={`risk-chip risk-chip--${selectedBand === 'High Risk' ? 'high' : selectedBand === 'Medium Risk' ? 'medium' : 'low'}`}>
              {selectedBand}
            </span>
            <span className="status-chip status-chip--neutral">{selectedRecord ? `${selectedRecord.account_id} selected` : 'Select an account'}</span>
          </div>

          <div className="action-center__search-input">
            <AppIcon name="search" size={18} />
            <input
              className="input-field"
              onChange={(event) => setAccountQuery(event.target.value)}
              placeholder="Search account id or transaction id"
              type="text"
              value={accountQuery}
            />
          </div>

          <div className="action-center__search-results">
            {accountMatches.map((record) => (
              <button
                key={`${record.account_id}-${record.transaction_id}`}
                className={`action-center__search-result ${form.account_id === record.account_id ? 'action-center__search-result--active' : ''}`}
                onClick={() => {
                  setForm((previous) => ({ ...previous, account_id: record.account_id }));
                  setAccountQuery(record.account_id);
                }}
                type="button"
              >
                <strong>{record.account_id}</strong>
                <span>{record.transaction_id}</span>
              </button>
            ))}
          </div>

          <div className="action-center__suggestions">
            {availableActions.map((action) => (
              <button
                key={action.value}
                className={`action-center__suggestion ${form.action_type === action.value ? 'action-center__suggestion--active' : ''}`}
                onClick={() => setForm((previous) => ({ ...previous, action_type: action.value }))}
                type="button"
              >
                <strong>{action.label}</strong>
                <span>{action.description}</span>
              </button>
            ))}
          </div>

          <select className="select-field" onChange={(event) => setForm((previous) => ({ ...previous, action_type: event.target.value }))} value={form.action_type}>
            {availableActions.map((action) => (
              <option key={action.value} value={action.value}>
                {action.label}
              </option>
            ))}
          </select>
          <textarea className="textarea-field" onChange={(event) => setForm((previous) => ({ ...previous, notes: event.target.value }))} placeholder="Notes or remediation details" value={form.notes} />
          {status ? <div className="status-chip status-chip--success">{status}</div> : null}
          {error ? <div className="status-chip status-chip--danger">{error}</div> : null}
          <button className="btn" disabled={!form.account_id} type="submit">
            Execute Action
          </button>
        </form>

        <div className="glass-card">
          <h3 className="section-title">Risk-Band Playbooks</h3>
          <div className="action-center__playbooks">
            {Object.entries(riskBandActions).map(([band, actions]) => (
              <div key={band} className={`action-center__playbook action-center__playbook--${band === 'High Risk' ? 'high' : band === 'Medium Risk' ? 'medium' : 'low'}`}>
                <div className="action-center__playbook-header">
                  <strong>{band}</strong>
                  <span>{actions.length} recommended actions</span>
                </div>
                <div className="action-center__playbook-list">
                  {actions.map((action) => (
                    <button
                      key={`${band}-${action.value}`}
                      className="action-center__playbook-pill"
                      onClick={() => setForm((previous) => ({ ...previous, action_type: action.value }))}
                      type="button"
                    >
                      {action.label}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-card">
          <h3 className="section-title">Recent Action History</h3>
          <div className="list-stack">
            {history.length ? (
              history.slice(0, 10).map((item) => (
                <div key={item.id} className="action-center__history">
                  <strong>{item.action_type}</strong>
                  <span>{item.account_id}</span>
                  <span>{formatDateTime(item.created_at)}</span>
                </div>
              ))
            ) : (
              <div className="empty-state">No action history available yet.</div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

export default ActionCenter;
