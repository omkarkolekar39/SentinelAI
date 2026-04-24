import { useEffect, useState } from 'react';

import NetworkGraphChart from '../../components/Charts/NetworkGraphChart';
import { getGraphSummary } from '../../api/mlEndpoints';
import './GraphInsights.css';

function GraphInsights() {
  const [graph, setGraph] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getGraphSummary()
      .then(setGraph)
      .catch((requestError) => setError(requestError.response?.data?.detail || 'Unable to load graph summary.'));
  }, []);

  return (
    <div className="page">
      <section className="page__header">
        <div>
          <span className="page__eyebrow">Graph Insights</span>
          <h1 className="page__title">Network-style account clustering and graph summary for the latest scored dataset</h1>
          <p className="page__subtitle">This panel gives you a simplified network view of accounts and their latest transactions, grouped by risk category.</p>
        </div>
      </section>

      {error ? <div className="status-chip status-chip--danger">{error}</div> : null}

      <section className="page-grid page-grid--2">
        <div className="glass-card">
          <h3 className="section-title">Cluster Summary</h3>
          <div className="list-stack">
            {graph?.clusters?.map((cluster) => (
              <div key={cluster.name} className="graph-insights__cluster">
                <strong>{cluster.name}</strong>
                <span>{cluster.count} linked accounts</span>
              </div>
            ))}
          </div>
        </div>
        <div className="glass-card">
          <h3 className="section-title">Network Canvas</h3>
          <NetworkGraphChart nodes={graph?.nodes} summary={graph?.summary} />
        </div>
      </section>
    </div>
  );
}

export default GraphInsights;
