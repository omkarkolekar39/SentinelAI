export const riskPalette = {
  'High Risk': {
    tone: 'high',
    color: 'var(--accent-red)',
    background: 'rgba(255, 107, 107, 0.12)',
  },
  'Medium Risk': {
    tone: 'medium',
    color: 'var(--accent-yellow)',
    background: 'rgba(246, 200, 95, 0.14)',
  },
  'Low Risk': {
    tone: 'low',
    color: 'var(--accent-green)',
    background: 'rgba(56, 211, 159, 0.12)',
  },
};

export function getRiskTone(riskCategory) {
  return riskPalette[riskCategory]?.tone ?? 'low';
}

export function getRiskCounts(records = []) {
  return records.reduce(
    (accumulator, record) => {
      if (record.risk_category === 'High Risk') {
        accumulator.high += 1;
      } else if (record.risk_category === 'Medium Risk') {
        accumulator.medium += 1;
      } else {
        accumulator.low += 1;
      }
      return accumulator;
    },
    { high: 0, medium: 0, low: 0 },
  );
}
