import { useEffect, useMemo, useState } from 'react';

import { getCustomerHistory, getCustomerProfile } from '../../api/actionEndpoints';
import { getLatestResults } from '../../api/dataEndpoints';
import { getFeatureStoreRecord } from '../../api/mlEndpoints';
import FeatureImpactChart from '../../components/Charts/FeatureImpactChart';
import SignalLineChart from '../../components/Charts/SignalLineChart';
import AppIcon from '../../components/UI/AppIcon';
import StatCard from '../../components/UI/StatCard';
import { getSelectedCustomerAccount, setSelectedCustomerAccount } from '../../store/reportStore';
import { formatScore } from '../../utils/formatters';
import './Customer360.css';

function Customer360() {
  const [records, setRecords] = useState([]);
  const [selectedAccount, setSelectedAccount] = useState('');
  const [accountQuery, setAccountQuery] = useState('');
  const [customer, setCustomer] = useState(null);
  const [featureStore, setFeatureStore] = useState({});
  const [history, setHistory] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    getLatestResults()
      .then((response) => {
        const nextRecords = response.records || [];
        setRecords(nextRecords);
        const preferredAccount = getSelectedCustomerAccount();
        const matchingAccount = nextRecords.find((record) => record.account_id === preferredAccount);
        const fallbackAccount = matchingAccount?.account_id || nextRecords[0]?.account_id || '';
        if (fallbackAccount) {
          setSelectedAccount(fallbackAccount);
          setAccountQuery(fallbackAccount);
        }
      })
      .catch((requestError) => setError(requestError.response?.data?.detail || 'Unable to load scored records.'));
  }, []);

  useEffect(() => {
    if (selectedAccount) {
      setSelectedCustomerAccount(selectedAccount);
    }
  }, [selectedAccount]);

  useEffect(() => {
    if (!selectedAccount) {
      return;
    }

    Promise.all([getCustomerProfile(selectedAccount), getFeatureStoreRecord(selectedAccount), getCustomerHistory(selectedAccount)])
      .then(([customerResponse, featureStoreResponse, historyResponse]) => {
        setCustomer(customerResponse);
        setFeatureStore(featureStoreResponse.features || {});
        setHistory(historyResponse.history || []);
      })
      .catch((requestError) => setError(requestError.response?.data?.detail || 'Unable to load Customer 360 profile.'));
  }, [selectedAccount]);

  const topFeatures = useMemo(() => Object.entries(customer?.features || {}).slice(0, 8), [customer]);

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

  const historySeries = useMemo(
    () =>
      history.map((item, index) => ({
        xLabel: `${index + 1}`,
        y: Number(item.risk_score || 0),
        label: item.transaction_id || item.account_id,
      })),
    [history],
  );

  return (
    <div className="page">
      <section className="page__header">
        <div>
          <span className="page__eyebrow">Customer 360</span>
          <h1 className="page__title">Search an account instantly and inspect its complete risk story</h1>
          <p className="page__subtitle">
            Customer 360 now uses a search-first experience so large record sets stay easier to navigate than a long
            selection box.
          </p>
        </div>
        <div className="page__actions customer-360__search-shell">
          <div className="customer-360__search-input">
            <AppIcon name="search" size={18} />
            <input
              className="input-field"
              onChange={(event) => setAccountQuery(event.target.value)}
              placeholder="Search account id or transaction id"
              type="text"
              value={accountQuery}
            />
          </div>
          <div className="customer-360__search-results">
            {accountMatches.map((record) => (
              <button
                key={`${record.account_id}-${record.transaction_id}`}
                className={`customer-360__search-result ${selectedAccount === record.account_id ? 'customer-360__search-result--active' : ''}`}
                onClick={() => {
                  setSelectedAccount(record.account_id);
                  setAccountQuery(record.account_id);
                }}
                type="button"
              >
                <strong>{record.account_id}</strong>
                <span>{record.transaction_id}</span>
              </button>
            ))}
          </div>
        </div>
      </section>

      {error ? <div className="status-chip status-chip--danger">{error}</div> : null}

      <section className="page-grid page-grid--4">
        <StatCard accent="var(--accent-blue)" description="Selected account under investigation." label="Account ID" value={customer?.account_id || '--'} />
        <StatCard accent="var(--accent-red)" description="Current hybrid risk score." label="Risk Score" value={customer?.current_risk_score || 0} />
        <StatCard accent="var(--accent-yellow)" description="Current traffic-light category." label="Risk Category" value={customer?.current_risk_category || '--'} />
        <StatCard accent="var(--accent-green)" description={`AE ${customer?.ae_loss || 0} • IF ${customer?.if_score || 0}`} label="Why This User" value={formatScore(customer?.current_risk_score)} />
      </section>

      <section className="page-grid page-grid--2">
        <div className="glass-card">
          <h3 className="section-title">Risk Driver Breakdown</h3>
          <FeatureImpactChart
            chartLabel="Top features behind this account's current risk level"
            contributions={customer?.explanation || []}
            emptyMessage="No explanation data available yet for this account."
            xLabel="Contribution magnitude"
            yLabel="Top feature drivers"
          />
        </div>
        <div className="glass-card">
          <h3 className="section-title">Top Features</h3>
          <div className="customer-360__feature-list">
            {topFeatures.length ? (
              topFeatures.map(([name, value]) => (
                <div key={name} className="customer-360__feature">
                  <strong>{name}</strong>
                  <span>{Number(value).toFixed(4)}</span>
                </div>
              ))
            ) : (
              <div className="empty-state">No feature data available yet.</div>
            )}
          </div>
        </div>
      </section>

      <section className="page-grid page-grid--2">
        <div className="glass-card">
          <h3 className="section-title">Historical Risk Trend</h3>
          <p className="metric-copy">X-axis: historical transaction sequence • Y-axis: hybrid risk score for this selected account</p>
          <SignalLineChart
            chartLabel="Historical hybrid risk score movement for the selected account"
            emptyMessage="This account does not have stored historical risk records yet."
            series={[
              {
                label: 'Risk Score',
                color: 'var(--accent-red)',
                fill: 'rgba(234, 87, 87, 0.14)',
                data: historySeries,
              },
            ]}
            xLabel="Historical sequence"
            yLabel="Risk score"
          />
        </div>
        <div className="glass-card">
          <h3 className="section-title">Feature Store Snapshot</h3>
          <div className="pill-list">
            {Object.entries(featureStore).slice(0, 12).map(([name, value]) => (
              <span key={name} className="status-chip status-chip--neutral">
                {name}: {Number(value).toFixed(2)}
              </span>
            ))}
          </div>
        </div>
      </section>

      <section className="page-grid page-grid--2">
        <div className="glass-card">
          <h3 className="section-title">Action History</h3>
          <div className="list-stack">
            {customer?.action_history?.length ? (
              customer.action_history.map((item) => (
                <div key={item.id} className="customer-360__history-item">
                  <strong>{item.action_type}</strong>
                  <span>{item.status}</span>
                </div>
              ))
            ) : (
              <div className="empty-state">No actions executed for this account yet.</div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

export default Customer360;
