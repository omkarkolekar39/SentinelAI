import { useEffect, useState } from 'react';

import { getCustomerHistory, getCustomerProfile } from '../../api/actionEndpoints';
import { getLatestResults } from '../../api/dataEndpoints';
import { getDashboardCharts, getDashboardSummary, getExecutiveReport, getRiskDirectoryData } from '../../api/mlEndpoints';
import RiskTable from '../../components/Dashboard/RiskTable';
import StatCard from '../../components/UI/StatCard';
import { getSelectedCustomerAccount } from '../../store/reportStore';
import './ReportsCenter.css';

function downloadFile(filename, content, mimeType = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

function toCsv(rows) {
  if (!rows.length) {
    return '';
  }
  const headers = Object.keys(rows[0]);
  const lines = [
    headers.join(','),
    ...rows.map((row) =>
      headers
        .map((header) => `"${String(row[header] ?? '').replace(/"/g, '""')}"`)
        .join(','),
    ),
  ];
  return lines.join('\n');
}

function ReportsCenter() {
  const [report, setReport] = useState(null);
  const [selectedAccount, setSelectedAccount] = useState('');
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    getExecutiveReport()
      .then(setReport)
      .catch((requestError) => setError(requestError.response?.data?.detail || 'Unable to load executive report.'));

    setSelectedAccount(getSelectedCustomerAccount());

    const syncSelectedAccount = () => setSelectedAccount(getSelectedCustomerAccount());
    window.addEventListener('focus', syncSelectedAccount);

    return () => window.removeEventListener('focus', syncSelectedAccount);
  }, []);

  async function handleDownloadAnalytics() {
    setStatus('');
    setError('');
    try {
      const [summary, charts, latestResults] = await Promise.all([
        getDashboardSummary(),
        getDashboardCharts(),
        getLatestResults(),
      ]);
      const topRows = (latestResults.records || [])
        .slice(0, 20)
        .map(
          (record) =>
            `${record.account_id} | ${record.transaction_id} | ${record.risk_category} | score ${record.risk_score}`,
        )
        .join('\n');
      const content = [
        `Analytics Report`,
        `Dataset ID: ${latestResults.dataset_id || '--'}`,
        `Model Version: ${latestResults.model_version || '--'}`,
        `High Risk: ${summary.high_risk_accounts}`,
        `Medium Risk: ${summary.medium_risk_accounts}`,
        `Low Risk: ${summary.low_risk_accounts}`,
        `Average Risk Score: ${summary.average_risk_score}`,
        `Distribution: ${JSON.stringify(charts.risk_distribution || {})}`,
        '',
        'Top Recent Records:',
        topRows || 'No rows available.',
      ].join('\n');
      downloadFile('analytics-report.txt', content);
      setStatus('Analytics report downloaded.');
    } catch (requestError) {
      setError(requestError.response?.data?.detail || 'Unable to download analytics report.');
    }
  }

  async function handleDownloadRiskDirectory() {
    setStatus('');
    setError('');
    try {
      const directory = await getRiskDirectoryData();
      const rows = [...(directory.high_risk || []), ...(directory.medium_risk || [])].map((record) => ({
        account_id: record.account_id,
        transaction_id: record.transaction_id,
        risk_score: record.risk_score,
        risk_category: record.risk_category,
        ae_loss: record.ae_loss,
        if_score: record.if_score,
      }));
      downloadFile('risk-directory-high-medium-report.csv', toCsv(rows), 'text/csv;charset=utf-8');
      setStatus('Risk directory report downloaded.');
    } catch (requestError) {
      setError(requestError.response?.data?.detail || 'Unable to download risk directory report.');
    }
  }

  async function handleDownloadXai() {
    setStatus('');
    setError('');
    try {
      const latestResults = await getLatestResults();
      const xaiLines = (latestResults.records || [])
        .filter((record) => record.explanation?.length)
        .slice(0, 25)
        .map((record) => {
          const explanation = record.explanation
            .map((item) => `  - ${item.feature}: contribution ${item.contribution}, value ${item.value}`)
            .join('\n');
          return [
            `Account: ${record.account_id}`,
            `Transaction: ${record.transaction_id}`,
            `Risk Score: ${record.risk_score}`,
            `Risk Category: ${record.risk_category}`,
            `Explanation Source: ${record.explanation_source || 'deterministic-surrogate'}`,
            explanation,
            '',
          ].join('\n');
        })
        .join('\n');
      downloadFile('xai-explainability-report.txt', xaiLines || 'No explainability records available.');
      setStatus('XAI report downloaded.');
    } catch (requestError) {
      setError(requestError.response?.data?.detail || 'Unable to download XAI report.');
    }
  }

  async function handleDownloadCustomer360() {
    setStatus('');
    setError('');
    if (!selectedAccount) {
      setError('Open Customer 360 and select a customer first so this report knows which investigation to export.');
      return;
    }

    try {
      const [customer, history] = await Promise.all([
        getCustomerProfile(selectedAccount),
        getCustomerHistory(selectedAccount),
      ]);
      const content = [
        'Customer 360 Investigation Report',
        `Account ID: ${customer.account_id}`,
        `Current Risk Score: ${customer.current_risk_score ?? '--'}`,
        `Current Risk Category: ${customer.current_risk_category ?? '--'}`,
        `AE Loss: ${customer.ae_loss ?? '--'}`,
        `IF Score: ${customer.if_score ?? '--'}`,
        '',
        'Top Explanation Drivers:',
        ...(customer.explanation || []).map((item) => `- ${item.feature}: contribution ${item.contribution}, value ${item.value}`),
        '',
        'Action History:',
        ...(customer.action_history || []).map((item) => `- ${item.action_type} | ${item.status} | ${item.notes || '--'}`),
        '',
        'Historical Records:',
        ...(history.history || []).map((item) => `- ${item.transaction_id} | ${item.risk_category} | ${item.risk_score}`),
      ].join('\n');
      downloadFile(`customer-360-investigation-${selectedAccount}.txt`, content);
      setStatus('Customer 360 investigation report downloaded.');
    } catch (requestError) {
      setError(requestError.response?.data?.detail || 'Unable to download Customer 360 report.');
    }
  }

  return (
    <div className="page">
      <section className="page__header">
        <div>
          <span className="page__eyebrow">Reports Center</span>
          <h1 className="page__title">Executive summary for the latest scored dataset and top risky accounts</h1>
          <p className="page__subtitle">
            This gives leadership a simple operational view of the last processed dataset while still linking back to
            concrete risky accounts and transactions.
          </p>
        </div>
      </section>

      {error ? <div className="status-chip status-chip--danger">{error}</div> : null}
      {status ? <div className="status-chip status-chip--success">{status}</div> : null}

      <section className="page-grid page-grid--4">
        <StatCard accent="var(--accent-blue)" description="Latest dataset processed by the backend." label="Latest Dataset" value={report?.latest_dataset?.dataset_id || '--'} />
        <StatCard accent="var(--accent-red)" description="High-risk accounts in the current executive snapshot." label="High Risk" value={report?.high_risk_accounts || 0} />
        <StatCard accent="var(--accent-yellow)" description="Medium-risk accounts in the current executive snapshot." label="Medium Risk" value={report?.medium_risk_accounts || 0} />
        <StatCard accent="var(--accent-green)" description="Low-risk accounts in the current executive snapshot." label="Low Risk" value={report?.low_risk_accounts || 0} />
      </section>

      <section className="glass-card reports-center__snapshot">
        <h3 className="section-title">Latest Dataset Snapshot</h3>
        <div className="reports-center__meta">
          <span>Uploader: {report?.latest_dataset?.uploader || '--'}</span>
          <span>Filename: {report?.latest_dataset?.filename || '--'}</span>
          <span>Model Version: {report?.latest_dataset?.model_version || '--'}</span>
          <span>Selected Customer: {selectedAccount || 'Choose in Customer 360 first'}</span>
        </div>
      </section>

      <section className="page-grid page-grid--2">
        <div className="glass-card reports-center__downloads">
          <h3 className="section-title">Downloadable Reports</h3>
          <div className="reports-center__download-grid">
            <button className="btn" onClick={handleDownloadAnalytics} type="button">
              Download Analytics Report
            </button>
            <button className="btn-secondary" onClick={handleDownloadRiskDirectory} type="button">
              Download Risk Directory Report
            </button>
            <button className="btn-ghost" onClick={handleDownloadXai} type="button">
              Download XAI Report
            </button>
            <button className="btn" onClick={handleDownloadCustomer360} type="button">
              Download Customer 360 Report
            </button>
          </div>
        </div>
        <div className="glass-card">
          <h3 className="section-title">Export Notes</h3>
          <div className="list-stack">
            <p className="section-copy">Analytics report includes latest scored rows, summary counts, and distribution context.</p>
            <p className="section-copy">Risk directory report exports only high-risk and medium-risk users, as requested.</p>
            <p className="section-copy">Customer 360 investigation export uses the customer you most recently selected in the Customer 360 page.</p>
          </div>
        </div>
      </section>

      <section className="glass-card">
        <h3 className="section-title">Top Risk Accounts</h3>
        <RiskTable records={report?.top_accounts || []} />
      </section>
    </div>
  );
}

export default ReportsCenter;
