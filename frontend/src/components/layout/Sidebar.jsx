import { useEffect, useState } from 'react';
import { NavLink } from 'react-router-dom';

import { useAuth } from '../../hooks/useAuth';
import AppIcon from '../UI/AppIcon';
import './Sidebar.css';

const allLinks = [
  { to: '/dashboard', label: 'DASHBOARD', icon: 'dashboard', roles: ['admin', 'analyst', 'viewer'] },
  { to: '/data-ingestion', label: 'DATA INGESTION', icon: 'upload', roles: ['admin', 'analyst', 'viewer'] },
  { to: '/dataset-history', label: 'DATASET HISTORY', icon: 'history', roles: ['admin', 'analyst', 'viewer'] },
  { to: '/analytics', label: 'ML ANALYTICS', icon: 'analytics', roles: ['admin', 'analyst', 'viewer'] },
  { to: '/risk-directory', label: 'RISK DIRECTORY', icon: 'risk', roles: ['admin', 'analyst', 'viewer'] },
  { to: '/customer-360', label: 'CUSTOMER 360', icon: 'customer', roles: ['admin', 'analyst', 'viewer'] },
  { to: '/xai-dashboard', label: 'EXPLAINABLE AI', icon: 'spark', roles: ['admin', 'analyst', 'viewer'] },
  { to: '/action-center', label: 'ACTION CENTER', icon: 'action', roles: ['admin', 'analyst'] },
  { to: '/audit-logs', label: 'AUDIT LOGS', icon: 'audit', roles: ['admin', 'analyst'] },
  { to: '/live-monitoring', label: 'LIVE MONITORING', icon: 'monitoring', roles: ['admin', 'analyst', 'viewer'] },
  { to: '/graph-insights', label: 'GRAPH INSIGHTS', icon: 'graph', roles: ['admin', 'analyst', 'viewer'] },
  { to: '/case-management', label: 'CASE MANAGEMENT', icon: 'cases', roles: ['admin', 'analyst', 'viewer'] },
  { to: '/model-registry', label: 'MODEL REGISTRY', icon: 'model', roles: ['admin', 'analyst', 'viewer'] },
  { to: '/reports-center', label: 'REPORTS CENTER', icon: 'report', roles: ['admin', 'analyst', 'viewer'] },
  { to: '/system-health', label: 'SYSTEM HEALTH', icon: 'health', roles: ['admin', 'analyst', 'viewer'] },
  { to: '/profile', label: 'PROFILE', icon: 'profile', roles: ['admin', 'analyst', 'viewer'] },
  { to: '/admin-approvals', label: 'ADMIN APPROVALS', icon: 'approvals', roles: ['admin'] },
];

function Sidebar({ isCollapsed, onToggleCollapse }) {
  const { user } = useAuth();
  const [workspaceBadge, setWorkspaceBadge] = useState('CONTROL GRID');
  const links = allLinks.filter((link) => link.roles.includes(user?.role || 'viewer'));

  useEffect(() => {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'SYSTEM ONLINE';
    setWorkspaceBadge(zone.replace(/_/g, ' ').toUpperCase());
  }, []);

  return (
    <aside className={`sidebar-container ${isCollapsed ? 'collapsed' : ''}`}>
      <button
        aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        className="sidebar-toggle-btn"
        onClick={onToggleCollapse}
        type="button"
      >
        <AppIcon name={isCollapsed ? 'chevronRight' : 'chevronLeft'} size={14} />
      </button>

      <div className="sidebar-brand">
        <div className="sidebar-brand__mark">
          <img alt="SentinelAI logo" src="/logo.svg" />
        </div>
        {!isCollapsed ? (
          <div className="sidebar-brand__copy">
            <strong>SentinelAI</strong>
            <span>Fraud Intelligence Console</span>
          </div>
        ) : null}
      </div>

      <nav className="sidebar-nav">
        <div className="nav-section-title">{isCollapsed ? 'OPS' : 'MAIN OPERATIONS'}</div>
        <ul className="nav-list">
          {links.map((item) => (
            <li key={item.to} className="nav-item">
              <NavLink
                to={item.to}
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                data-tooltip={item.label}
              >
                <div className="icon-box">
                  <AppIcon name={item.icon} size={20} />
                </div>
                {!isCollapsed ? <span className="nav-label">{item.label}</span> : null}
                <div className="active-glow-bar" />
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <div className="sidebar-terminal-footer">
        {!isCollapsed ? (
          <div className="footer-status-text">
            <div className="location-badge">
              <AppIcon className="globe-icon-spin" name="globe" size={12} />
              <span className="location-text">{workspaceBadge}</span>
            </div>
          </div>
        ) : null}

        <div className="sidebar-terminal-card">
          <span className="sidebar-terminal-card__icon">
            <AppIcon name="bell" size={16} />
          </span>
          {!isCollapsed ? (
            <div className="sidebar-terminal-card__copy">
              <strong>{(user?.role || 'viewer').toUpperCase()}</strong>
              <span>Secure session active</span>
            </div>
          ) : null}
        </div>
      </div>
    </aside>
  );
}

export default Sidebar;
