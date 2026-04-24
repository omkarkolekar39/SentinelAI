import { useEffect, useMemo, useState } from 'react';

import { getDatasetHistory, getDatasetHistoryDetail } from '../../api/dataEndpoints';
import RiskTable from '../../components/Dashboard/RiskTable';
import StatCard from '../../components/UI/StatCard';
import './DatasetHistory.css';

function DatasetHistory() {
  const [runs, setRuns] = useState([]);
  const [selectedDatasetId, setSelectedDatasetId] = useState('');
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getDatasetHistory()
      .then((response) => {
        setRuns(response);
        if (response[0]?.dataset_id) {
          setSelectedDatasetId(response[0].dataset_id);
        }
      })
      .catch((requestError) => setError(requestError.response?.data?.detail || 'Unable to load dataset history.'));
  }, []);

  useEffect(() => {
    if (!selectedDatasetId) {
      return;
    }

    getDatasetHistoryDetail(selectedDatasetId)
      .then(setDetail)
      .catch((requestError) => setError(requestError.response?.data?.detail || 'Unable to load dataset history detail.'));
  }, [selectedDatasetId]);

  const selectedRun = useMemo(() => detail?.run || null, [detail]);

  return (
    <div className="page">
      <section className="page__header">
        <div>
          <span className="page__eyebrow">Dataset History</span>
          <h1 className="page__title">Track every upload, thresholds used, detected columns, and stored scored records</h1>
          <p className="page__subtitle">
            This page gives you a persistent history of uploads so you can trace who uploaded a file, what thresholds
            were used, and which records ranked highest in risk for that dataset.
          </p>
        </div>
        <div className="page__actions">
          <select className="select-field" onChange={(event) => setSelectedDatasetId(event.target.value)} value={selectedDatasetId}>
            {runs.map((run) => (
              <option key={run.dataset_id} value={run.dataset_id}>
                {run.dataset_id}
              </option>
            ))}
          </select>
        </div>
      </section>

      {error ? <div className="status-chip status-chip--danger">{error}</div> : null}

      <section className="page-grid page-grid--4">
        <StatCard accent="var(--accent-blue)" description="Unique identifier for the selected upload run." label="Dataset ID" value={selectedRun?.dataset_id || '--'} />
        <StatCard accent="var(--accent-green)" description="Original filename uploaded into the fraud pipeline." label="Filename" value={selectedRun?.filename || '--'} />
        <StatCard accent="var(--accent-yellow)" description="Rows processed in the unified pipeline." label="Rows Processed" value={selectedRun?.rows_processed || 0} />
        <StatCard accent="var(--accent-red)" description="Model version used for scoring." label="Model Version" value={selectedRun?.model_version || '--'} />
      </section>

      <section className="page-grid page-grid--2">
        <div className="glass-card">
          <h3 className="section-title">Detected Columns</h3>
          <div className="pill-list">
            {(selectedRun?.detected_columns || []).map((column) => (
              <span key={column} className="status-chip status-chip--neutral">
                {column}
              </span>
            ))}
          </div>
        </div>
        <div className="glass-card">
          <h3 className="section-title">Thresholds and Summary</h3>
          <div className="dataset-history__summary-grid">
            <div className="dataset-history__summary-item">
              <strong>High Threshold</strong>
              <span>{selectedRun?.thresholds?.high ?? '--'}</span>
            </div>
            <div className="dataset-history__summary-item">
              <strong>Medium Threshold</strong>
              <span>{selectedRun?.thresholds?.medium ?? '--'}</span>
            </div>
            <div className="dataset-history__summary-item">
              <strong>High Risk</strong>
              <span>{selectedRun?.scoring_summary?.high_risk ?? 0}</span>
            </div>
            <div className="dataset-history__summary-item">
              <strong>Medium Risk</strong>
              <span>{selectedRun?.scoring_summary?.medium_risk ?? 0}</span>
            </div>
          </div>
        </div>
      </section>

      <section className="glass-card">
        <h3 className="section-title">Top Stored Records</h3>
        <RiskTable records={detail?.records || []} />
      </section>
    </div>
  );
}

export default DatasetHistory;
