import './RiskDistributionChart.css';

const chartMeta = [
  { key: 'High Risk', color: '#ff6b6b', tone: 'high' },
  { key: 'Medium Risk', color: '#f6c85f', tone: 'medium' },
  { key: 'Low Risk', color: '#38d39f', tone: 'low' },
];

function RiskDistributionChart({ distribution = {} }) {
  const values = chartMeta.map((item) => distribution[item.key] || 0);
  const total = values.reduce((sum, value) => sum + value, 0);
  const safeTotal = total || 1;

  let currentAngle = 0;
  const segments = chartMeta.map((item) => {
    const value = distribution[item.key] || 0;
    const angle = (value / safeTotal) * 360;
    const segment = `${item.color} ${currentAngle}deg ${currentAngle + angle}deg`;
    currentAngle += angle;
    return segment;
  });

  return (
    <div className="risk-distribution-chart">
      <div
        className="risk-distribution-chart__donut"
        style={{
          background: `conic-gradient(${segments.join(', ') || '#dfe7f5 0deg 360deg'})`,
        }}
      >
        <div className="risk-distribution-chart__center">
          <strong>{total}</strong>
          <span>Total users</span>
        </div>
      </div>

      <div className="risk-distribution-chart__legend">
        {chartMeta.map((item) => {
          const value = distribution[item.key] || 0;
          const percentage = total ? ((value / total) * 100).toFixed(1) : '0.0';
          return (
            <div key={item.key} className={`risk-distribution-chart__legend-item risk-distribution-chart__legend-item--${item.tone}`}>
              <div className="risk-distribution-chart__legend-main">
                <span className="risk-distribution-chart__swatch" style={{ '--swatch-color': item.color }} />
                <div>
                  <strong>{item.key}</strong>
                  <span>{percentage}% share</span>
                </div>
              </div>
              <div className="risk-distribution-chart__legend-metrics">
                <strong>{value}</strong>
                <span>users</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default RiskDistributionChart;
