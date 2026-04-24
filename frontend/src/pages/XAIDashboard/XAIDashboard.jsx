import { useEffect, useMemo, useState } from 'react';

import { getLatestResults } from '../../api/dataEndpoints';
import ShapWaterfallChart from '../../components/Charts/ShapWaterfallChart';
import './XAIDashboard.css';

function XAIDashboard() {
  const [records, setRecords] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    getLatestResults()
      .then((response) => setRecords(response.records || []))
      .catch((requestError) => setError(requestError.response?.data?.detail || 'Unable to load explanation data.'));
  }, []);

  const aggregateContributions = useMemo(() => {
    const totals = {};
    records.forEach((record) => {
      (record.explanation || []).forEach((item) => {
        totals[item.feature] = (totals[item.feature] || 0) + item.contribution;
      });
    });
    return Object.entries(totals)
      .map(([feature, contribution]) => ({ feature, contribution, value: contribution }))
      .sort((left, right) => right.contribution - left.contribution)
      .slice(0, 8);
  }, [records]);

  return (
    <div className="page">
      <section className="page__header">
        <div>
          <span className="page__eyebrow">Explainable AI</span>
          <h1 className="page__title">Feature contribution visibility for the latest fraud scoring run</h1>
          <p className="page__subtitle">
            This view aggregates explanation strength across the latest dataset so you can see which features most often
            drive the model toward higher fraud suspicion.
          </p>
        </div>
      </section>

      {error ? <div className="status-chip status-chip--danger">{error}</div> : null}

      <section className="page-grid page-grid--2">
        <div className="glass-card">
          <h3 className="section-title">Top Global Drivers</h3>
          <ShapWaterfallChart contributions={aggregateContributions} />
        </div>
        <div className="glass-card">
          <h3 className="section-title">Single-Record Explanation Sample</h3>
          <ShapWaterfallChart contributions={records[0]?.explanation || []} />
        </div>
      </section>
    </div>
  );
}

export default XAIDashboard;
