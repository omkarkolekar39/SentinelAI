import './AutoencoderChart.css';

function AutoencoderChart({
  timeline = [],
  series,
  valueKey = 'risk_score',
  chartLabel = 'Risk score trend for latest processed records',
  xLabel = 'Transaction sequence',
  yLabel = 'Risk score',
  accent = 'var(--accent-blue)',
  fill = 'rgba(44, 127, 255, 0.14)',
  emptyMessage = 'Upload a dataset to render this chart.',
}) {
  const pointsSource = (series || timeline).map((item, index) => ({
    id: item.transaction_id || item.account_id || `point-${index + 1}`,
    label: item.transaction_id || item.account_id || `Point ${index + 1}`,
    value: Number(item[valueKey] ?? item.value ?? 0),
    riskCategory: item.risk_category || 'Low Risk',
  }));

  if (!pointsSource.length) {
    return <div className="empty-state">{emptyMessage}</div>;
  }

  const width = 700;
  const height = 260;
  const padding = 26;
  const maxValue = Math.max(...pointsSource.map((item) => item.value), 1);
  const step = (width - padding * 2) / Math.max(pointsSource.length - 1, 1);

  const points = pointsSource
    .map((item, index) => {
      const x = padding + index * step;
      const y = height - padding - (item.value / maxValue) * (height - padding * 2);
      return `${x},${y}`;
    })
    .join(' ');

  return (
    <div className="autoencoder-chart" style={{ '--chart-accent': accent, '--chart-fill': fill }}>
      <svg className="autoencoder-chart__svg" viewBox={`0 0 ${width} ${height}`} role="img">
        {[0.2, 0.4, 0.6, 0.8].map((tick) => {
          const y = height - padding - tick * (height - padding * 2);
          return <line key={tick} className="autoencoder-chart__grid" x1={padding} x2={width - padding} y1={y} y2={y} />;
        })}
        <path className="autoencoder-chart__area" d={`M ${padding},${height - padding} ${points} ${width - padding},${height - padding} Z`} />
        <polyline className="autoencoder-chart__line" points={points} />
        {pointsSource.map((item, index) => {
          const x = padding + index * step;
          const y = height - padding - (item.value / maxValue) * (height - padding * 2);
          return (
            <g key={`${item.id}-${index}`}>
              <circle className="autoencoder-chart__dot" cx={x} cy={y} r="4.5" />
              <title>{`${item.label}: ${item.value.toFixed(4)} (${item.riskCategory})`}</title>
            </g>
          );
        })}
      </svg>
      <div className="autoencoder-chart__axis">
        <span>{chartLabel}</span>
        <span>{`Y-axis: ${yLabel} • X-axis: ${xLabel}`}</span>
      </div>
    </div>
  );
}

export default AutoencoderChart;
