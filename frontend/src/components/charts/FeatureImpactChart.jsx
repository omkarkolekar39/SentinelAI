import './FeatureImpactChart.css';

function FeatureImpactChart({
  contributions = [],
  xLabel = 'Contribution magnitude',
  yLabel = 'Feature',
  chartLabel = 'Feature contribution breakdown',
  emptyMessage = 'No explanation data available for this account yet.',
}) {
  const items = [...contributions]
    .sort((left, right) => Math.abs(right.contribution) - Math.abs(left.contribution))
    .slice(0, 8);

  if (!items.length) {
    return <div className="empty-state">{emptyMessage}</div>;
  }

  const maxValue = Math.max(...items.map((item) => Math.abs(item.contribution)), 1);

  return (
    <div className="feature-impact-chart">
      <div className="feature-impact-chart__axis-copy">
        <span>{chartLabel}</span>
        <span>{`X-axis: ${xLabel} • Y-axis: ${yLabel}`}</span>
      </div>

      <div className="feature-impact-chart__plot">
        <div className="feature-impact-chart__axis-label feature-impact-chart__axis-label--y">{yLabel}</div>
        <div className="feature-impact-chart__rows">
          {items.map((item) => (
            <div key={item.feature} className="feature-impact-chart__row">
              <div className="feature-impact-chart__meta">
                <strong>{item.feature}</strong>
                <span>{Number(item.value).toFixed(4)}</span>
              </div>
              <div className="feature-impact-chart__track">
                <div className="feature-impact-chart__bar" style={{ width: `${(Math.abs(item.contribution) / maxValue) * 100}%` }} />
                <span className="feature-impact-chart__value">{Number(item.contribution).toFixed(4)}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="feature-impact-chart__axis-label feature-impact-chart__axis-label--x">{xLabel}</div>
    </div>
  );
}

export default FeatureImpactChart;
