import './ScatterRiskChart.css';

const categoryColors = {
  'High Risk': 'var(--accent-red)',
  'Medium Risk': 'var(--accent-yellow)',
  'Low Risk': 'var(--accent-green)',
};

function ScatterRiskChart({
  points = [],
  xLabel = 'X axis',
  yLabel = 'Y axis',
  chartLabel = 'Scatter plot',
  emptyMessage = 'Upload a dataset to render this chart.',
}) {
  if (!points.length) {
    return <div className="empty-state">{emptyMessage}</div>;
  }

  const width = 860;
  const height = 320;
  const padding = { top: 24, right: 24, bottom: 56, left: 64 };
  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;
  const maxX = Math.max(...points.map((point) => Number(point.x) || 0), 1);
  const maxY = Math.max(...points.map((point) => Number(point.y) || 0), 1);

  function getX(value) {
    return padding.left + (Number(value) / maxX) * chartWidth;
  }

  function getY(value) {
    return padding.top + (1 - Number(value) / maxY) * chartHeight;
  }

  return (
    <div className="scatter-risk-chart">
      <div className="scatter-risk-chart__legend">
        {Object.entries(categoryColors).map(([label, color]) => (
          <span key={label} className="scatter-risk-chart__legend-item">
            <span className="scatter-risk-chart__legend-swatch" style={{ '--legend-color': color }} />
            {label}
          </span>
        ))}
      </div>

      <svg className="scatter-risk-chart__svg" viewBox={`0 0 ${width} ${height}`} role="img">
        {[0, 0.25, 0.5, 0.75, 1].map((tick) => {
          const y = padding.top + (1 - tick) * chartHeight;
          const x = padding.left + tick * chartWidth;
          return (
            <g key={tick}>
              <line className="scatter-risk-chart__grid" x1={padding.left} x2={width - padding.right} y1={y} y2={y} />
              <line className="scatter-risk-chart__grid scatter-risk-chart__grid--vertical" x1={x} x2={x} y1={padding.top} y2={height - padding.bottom} />
              <text className="scatter-risk-chart__tick" x={padding.left - 12} y={y + 4}>
                {(maxY * tick).toFixed(maxY > 10 ? 0 : 2)}
              </text>
              <text className="scatter-risk-chart__tick" x={x} y={height - padding.bottom + 24}>
                {(maxX * tick).toFixed(maxX > 10 ? 0 : 2)}
              </text>
            </g>
          );
        })}

        {points.map((point, index) => {
          const radius = 4 + (Number(point.riskScore) / 100) * 6;
          return (
            <g key={`${point.label}-${index}`}>
              <circle
                className="scatter-risk-chart__dot"
                cx={getX(point.x)}
                cy={getY(point.y)}
                r={radius}
                style={{ '--dot-color': categoryColors[point.riskCategory] || 'var(--accent-blue)' }}
              />
              <title>{`${point.label}: IF ${Number(point.x).toFixed(4)} • AE ${Number(point.y).toFixed(4)} • Risk ${Number(point.riskScore).toFixed(2)}`}</title>
            </g>
          );
        })}

        <text className="scatter-risk-chart__axis-title scatter-risk-chart__axis-title--y" x="20" y={height / 2}>
          {yLabel}
        </text>
        <text className="scatter-risk-chart__axis-title" x={width / 2} y={height - 12}>
          {xLabel}
        </text>
      </svg>

      <div className="scatter-risk-chart__axis-copy">
        <span>{chartLabel}</span>
        <span>{`X-axis: ${xLabel} • Y-axis: ${yLabel} • Dot size: risk score`}</span>
      </div>
    </div>
  );
}

export default ScatterRiskChart;
