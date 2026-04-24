import './ShapWaterfallChart.css';

function ShapWaterfallChart({ contributions = [] }) {
  if (!contributions.length) {
    return <div className="empty-state">No explanation data available yet. Enable explanations during scoring.</div>;
  }

  const maxValue = Math.max(...contributions.map((item) => Math.abs(item.contribution)), 1);

  return (
    <div className="shap-waterfall-chart">
      {contributions.map((item) => (
        <div key={item.feature} className="shap-waterfall-chart__row">
          <div className="shap-waterfall-chart__meta">
            <strong>{item.feature}</strong>
            <span>{Number(item.contribution).toFixed(4)}</span>
          </div>
          <div className="shap-waterfall-chart__track">
            <div className="shap-waterfall-chart__bar" style={{ width: `${(Math.abs(item.contribution) / maxValue) * 100}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}

export default ShapWaterfallChart;
