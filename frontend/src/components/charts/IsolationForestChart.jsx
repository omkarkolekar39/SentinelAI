import './IsolationForestChart.css';

function IsolationForestChart({ diagnostics = {} }) {
  const items = [
    { label: 'Mean IF Score', value: diagnostics.mean_if_score ?? 0, color: '#5ca3ff' },
    { label: 'Mean AE Loss', value: diagnostics.mean_ae_loss ?? 0, color: '#38d39f' },
    { label: 'Max Risk Score', value: diagnostics.max_risk_score ?? 0, color: '#ff6b6b' },
  ];
  const maxValue = Math.max(...items.map((item) => Number(item.value) || 0), 1);

  return (
    <div className="isolation-forest-chart">
      {items.map((item) => {
        const value = Number(item.value) || 0;
        const circumference = 2 * Math.PI * 40;
        const progress = Math.min(value / maxValue, 1);
        const dashOffset = circumference * (1 - progress);

        return (
          <div key={item.label} className="isolation-forest-chart__item">
            <svg className="isolation-forest-chart__ring" viewBox="0 0 100 100">
              <circle className="isolation-forest-chart__ring-track" cx="50" cy="50" r="40" />
              <circle
                className="isolation-forest-chart__ring-progress"
                cx="50"
                cy="50"
                r="40"
                style={{
                  '--ring-color': item.color,
                  strokeDasharray: circumference,
                  strokeDashoffset: dashOffset,
                }}
              />
            </svg>
            <div className="isolation-forest-chart__content">
              <span>{item.label}</span>
              <strong>{value.toFixed(4)}</strong>
              <p>{`${Math.round(progress * 100)}% of current range`}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default IsolationForestChart;
