import './SignalLineChart.css';

function SignalLineChart({
  series = [],
  chartLabel = 'Signal chart',
  xLabel = 'Sequence',
  yLabel = 'Value',
  emptyMessage = 'Upload a dataset to render this chart.',
  thresholds = [],
}) {
  const activeSeries = series.filter((item) => item?.data?.length);

  if (!activeSeries.length) {
    return <div className="empty-state">{emptyMessage}</div>;
  }

  const width = 860;
  const height = 320;
  const padding = { top: 28, right: 24, bottom: 56, left: 64 };
  const allPoints = activeSeries.flatMap((item) => item.data);
  const maxValue = Math.max(...allPoints.map((item) => Number(item.y) || 0), ...thresholds.map((item) => item.value || 0), 1);
  const minValue = Math.min(...allPoints.map((item) => Number(item.y) || 0), 0);
  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;
  const pointCount = Math.max(...activeSeries.map((item) => item.data.length));
  const shouldRenderDots = pointCount <= 140;
  const valueRange = Math.max(maxValue - minValue, 1);

  function getX(index, total) {
    return padding.left + (index / Math.max(total - 1, 1)) * chartWidth;
  }

  function getY(value) {
    return padding.top + (1 - (Number(value) - minValue) / valueRange) * chartHeight;
  }

  const xTicks = Array.from({ length: Math.min(5, pointCount) }, (_, index) => {
    const tickIndex = Math.round((index / Math.max(Math.min(5, pointCount) - 1, 1)) * Math.max(pointCount - 1, 0));
    return tickIndex;
  });

  return (
    <div className="signal-line-chart">
      <div className="signal-line-chart__legend">
        {activeSeries.map((item) => (
          <span key={item.label} className="signal-line-chart__legend-item">
            <span className="signal-line-chart__legend-swatch" style={{ '--legend-color': item.color }} />
            {item.label}
          </span>
        ))}
      </div>

      <svg className="signal-line-chart__svg" viewBox={`0 0 ${width} ${height}`} role="img">
        {[0, 0.25, 0.5, 0.75, 1].map((tick) => {
          const value = minValue + valueRange * tick;
          const y = getY(value);
          return (
            <g key={tick}>
              <line className="signal-line-chart__grid" x1={padding.left} x2={width - padding.right} y1={y} y2={y} />
              <text className="signal-line-chart__tick" x={padding.left - 12} y={y + 4}>
                {value.toFixed(value > 10 ? 0 : 2)}
              </text>
            </g>
          );
        })}

        {xTicks.map((tickIndex) => {
          const x = getX(tickIndex, pointCount);
          const label = activeSeries[0].data[tickIndex]?.xLabel || `${tickIndex + 1}`;
          return (
            <g key={tickIndex}>
              <line className="signal-line-chart__grid signal-line-chart__grid--vertical" x1={x} x2={x} y1={padding.top} y2={height - padding.bottom} />
              <text className="signal-line-chart__tick" x={x} y={height - padding.bottom + 24}>
                {label}
              </text>
            </g>
          );
        })}

        {thresholds.map((threshold) => {
          const y = getY(threshold.value);
          return (
            <g key={threshold.label}>
              <line className="signal-line-chart__threshold" style={{ '--threshold-color': threshold.color }} x1={padding.left} x2={width - padding.right} y1={y} y2={y} />
              <text className="signal-line-chart__threshold-label" x={width - padding.right - 4} y={y - 8}>
                {threshold.label}
              </text>
            </g>
          );
        })}

        {activeSeries.map((item) => {
          const points = item.data.map((point, index) => `${getX(index, item.data.length)},${getY(point.y)}`).join(' ');
          const area = `${padding.left},${height - padding.bottom} ${points} ${getX(item.data.length - 1, item.data.length)},${height - padding.bottom}`;

          return (
            <g key={item.label}>
              {item.fill ? <polygon className="signal-line-chart__area" style={{ '--area-fill': item.fill }} points={area} /> : null}
              <polyline className="signal-line-chart__line" style={{ '--line-color': item.color }} points={points} />
              {shouldRenderDots
                ? item.data.map((point, index) => (
                    <g key={`${item.label}-${point.xLabel}-${index}`}>
                      <circle
                        className="signal-line-chart__dot"
                        style={{ '--dot-color': item.color }}
                        cx={getX(index, item.data.length)}
                        cy={getY(point.y)}
                        r="3.8"
                      />
                      <title>{`${item.label} • ${point.xLabel}: ${Number(point.y).toFixed(4)}`}</title>
                    </g>
                  ))
                : null}
            </g>
          );
        })}

        <text className="signal-line-chart__axis-title signal-line-chart__axis-title--y" x="20" y={height / 2}>
          {yLabel}
        </text>
        <text className="signal-line-chart__axis-title" x={width / 2} y={height - 12}>
          {xLabel}
        </text>
      </svg>

      <div className="signal-line-chart__axis-copy">
        <span>{chartLabel}</span>
        <span>{`X-axis: ${xLabel} • Y-axis: ${yLabel}`}</span>
      </div>
    </div>
  );
}

export default SignalLineChart;
