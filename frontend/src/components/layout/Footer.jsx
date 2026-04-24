import { useEffect, useState } from 'react';

import AppIcon from '../UI/AppIcon';
import { formatTime } from '../../utils/formatters';
import './Footer.css';

const dockItems = [
  { key: 'github', label: 'GitHub', icon: 'github', className: 'footer-dock__item--dark' },
  { key: 'linkedin', label: 'LinkedIn', icon: 'linkedin', className: 'footer-dock__item--blue' },
  { key: 'portfolio', label: 'Portfolio', icon: 'globe', className: 'footer-dock__item--teal' },
];

function Footer() {
  const [istTime, setIstTime] = useState(() => formatTime());

  useEffect(() => {
    const interval = setInterval(() => {
      setIstTime(formatTime());
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  return (
    <footer className="footer">
      <div className="footer__brand">
        <img alt="SentinelAI logo" className="footer__logo" src="/logo.svg" />
        <div>
          <p>SentinelAI Fraud Detect Platform</p>
          <span>Unified intelligence, approvals, analytics, and case response.</span>
        </div>
      </div>

      <div className="footer__status-grid">
        <div className="footer__status-card">
          <span>
            <AppIcon name="signal" size={14} />
            Realtime monitoring
          </span>
          <strong>Ready for new scored traffic</strong>
        </div>
        <div className="footer__status-card">
          <span>
            <AppIcon name="clock" size={14} />
            Indian Standard Time
          </span>
          <strong>{istTime} IST</strong>
        </div>
      </div>

      <div className="footer-dock">
        {dockItems.map((item) => (
          <button key={item.key} className={`footer-dock__item ${item.className}`} type="button">
            <AppIcon name={item.icon} size={16} />
            <span className="footer-dock__label">{item.label}</span>
          </button>
        ))}
      </div>

      <div className="footer__meta">
        <strong>Premium Intelligence UI</strong>
        <span>3D surfaces, traffic-light visuals, and unified navigation.</span>
      </div>
    </footer>
  );
}

export default Footer;
