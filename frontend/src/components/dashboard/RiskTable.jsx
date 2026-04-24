import { formatScore } from '../../utils/formatters';
import { getRiskTone } from '../../utils/risk';
import './RiskTable.css';

function defaultMetricFormatter(value) {
  if (value === null || value === undefined || Number.isNaN(Number(value))) {
    return '--';
  }
  return Number(value).toFixed(4);
}

function RiskTable({ records = [], compact = false, metricColumn = null }) {
  if (!records.length) {
    return <div className="empty-state">No risk records available for this view yet.</div>;
  }

  return (
    <div className={`risk-table ${compact ? 'risk-table--compact' : ''}`}>
      <table className="data-table">
        <thead>
          <tr>
            <th>Account</th>
            <th>Transaction</th>
            {metricColumn ? <th>{metricColumn.label}</th> : null}
            <th>Risk Score</th>
            <th>Risk Band</th>
          </tr>
        </thead>
        <tbody>
          {records.map((record) => (
            <tr key={`${record.account_id}-${record.transaction_id}`}>
              <td>{record.account_id}</td>
              <td>{record.transaction_id}</td>
              {metricColumn ? (
                <td>
                  {(metricColumn.format || defaultMetricFormatter)(
                    typeof metricColumn.value === 'function' ? metricColumn.value(record) : record[metricColumn.key],
                    record,
                  )}
                </td>
              ) : null}
              <td>{formatScore(record.risk_score)}</td>
              <td>
                <span className={`risk-chip risk-chip--${getRiskTone(record.risk_category)}`}>{record.risk_category}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default RiskTable;
