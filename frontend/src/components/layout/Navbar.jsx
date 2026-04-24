import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';

import { useAuth } from '../../hooks/useAuth';
import { formatTime } from '../../utils/formatters';
import AppIcon from '../UI/AppIcon';
import NotificationBell from '../UI/NotificationBell';
import ProfileDropdown from '../UI/ProfileDropdown';
import './Navbar.css';

const pageTitles = {
  '/dashboard': 'Role Dashboard',
  '/data-ingestion': 'Data Ingestion',
  '/analytics': 'Fraud Analytics',
  '/risk-directory': 'Risk Directory',
  '/customer-360': 'Customer 360',
  '/xai-dashboard': 'Explainable AI',
  '/live-monitoring': 'Live Monitoring',
  '/action-center': 'Action Center',
  '/case-management': 'Case Management',
  '/audit-logs': 'Audit Logs',
  '/graph-insights': 'Graph Insights',
  '/simulation-lab': 'Simulation Lab',
  '/model-registry': 'Model Registry',
  '/reports-center': 'Reports Center',
  '/system-health': 'System Health',
  '/admin-approvals': 'Admin Approvals',
  '/profile': 'Profile',
};

function Navbar({ isSidebarCollapsed, onToggleSidebar }) {
  const location = useLocation();
  const { user } = useAuth();
  const [istTime, setIstTime] = useState(() => formatTime());

  useEffect(() => {
    const interval = setInterval(() => {
      setIstTime(formatTime());
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="navbar">
      <div className="navbar__title-block">
        <button
          aria-label={isSidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="navbar__sidebar-toggle"
          onClick={onToggleSidebar}
          type="button"
        >
          <AppIcon name="menu" size={18} />
        </button>
        <div className="navbar__logo">
          <img alt="SentinelAI logo" src="/logo.svg" />
        </div>
        <div>
          <p className="navbar__eyebrow">SentinelAI Enterprise Console</p>
          <h2 className="navbar__title">{pageTitles[location.pathname] || 'SentinelAI Workspace'}</h2>
        </div>
      </div>
      <div className="navbar__actions">
        <div className="navbar__workspace-chip">
          <span>
            <AppIcon name="signal" size={14} />
            Live workspace
          </span>
          <strong>
            <AppIcon name="clock" size={14} />
            {istTime} IST
          </strong>
        </div>
        <div className="navbar__identity">
          <span className="navbar__identity-label">Active Role</span>
          <strong>{user?.role || 'viewer'}</strong>
        </div>
        <NotificationBell />
        <ProfileDropdown />
      </div>
    </div>
  );
}

export default Navbar;
