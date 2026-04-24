import { getRiskTone } from '../../utils/risk';
import './NetworkGraphChart.css';

function NetworkGraphChart({ nodes = [], summary = {} }) {
  if (!nodes.length) {
    return <div className="empty-state">No graph nodes available. Process a dataset to generate network insights.</div>;
  }

  return (
    <div className="network-graph-chart">
      <div className="network-graph-chart__summary">
        <span>Accounts: {summary.accounts || 0}</span>
        <span>Transactions: {summary.transactions || 0}</span>
        <span>High Risk: {summary.high_risk_accounts || 0}</span>
      </div>
      <div className="network-graph-chart__canvas">
        {nodes.slice(0, 28).map((node) => (
          <div key={node.id} className={`network-graph-chart__node network-graph-chart__node--${getRiskTone(node.group)}`}>
            <strong>{node.label}</strong>
            <span>{node.risk_score.toFixed(1)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default NetworkGraphChart;
