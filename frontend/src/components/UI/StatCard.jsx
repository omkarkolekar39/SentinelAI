import { formatNumber } from '../../utils/formatters';
import './StatCard.css';

function StatCard({ accent = 'var(--accent-blue)', label, value, description }) {
  return (
    <article className="stat-card" style={{ '--stat-accent': accent }}>
      <span className="stat-card__label">{label}</span>
      <strong className="stat-card__value">{typeof value === 'number' ? formatNumber(value) : value}</strong>
      {description ? <p className="stat-card__description">{description}</p> : null}
    </article>
  );
}

export default StatCard;
