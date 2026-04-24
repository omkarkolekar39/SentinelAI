import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';

import './App.css';
import AppLayout from './components/Layout/AppLayout';
import { AuthProvider } from './contexts/AuthContext';
import { NotificationProvider } from './contexts/NotificationContext';
import { useAuth } from './hooks/useAuth';
import AdminApprovals from './pages/AdminApprovals/AdminApprovals';
import AlertCenter from './pages/AlertCenter/AlertCenter';
import ActionCenter from './pages/ActionCenter/ActionCenter';
import Analytics from './pages/Analytics/Analytics';
import AuditLogs from './pages/AuditLogs/AuditLogs';
import Auth from './pages/Auth/Auth';
import CaseManagement from './pages/CaseManagement/CaseManagement';
import Customer360 from './pages/Customer360/Customer360';
import DataIngestion from './pages/DataIngestion/DataIngestion';
import DatasetHistory from './pages/DatasetHistory/DatasetHistory';
import AdminDashboard from './pages/Dashboards/AdminDashboard/AdminDashboard';
import AnalystDashboard from './pages/Dashboards/AnalystDashboard/AnalystDashboard';
import ViewerDashboard from './pages/Dashboards/ViewerDashboard/ViewerDashboard';
import GraphInsights from './pages/GraphInsights/GraphInsights';
import LiveMonitoring from './pages/LiveMonitoring/LiveMonitoring';
import ModelRegistry from './pages/ModelRegistry/ModelRegistry';
import Profile from './pages/Profile/Profile';
import ReportsCenter from './pages/ReportsCenter/ReportsCenter';
import RiskDirectory from './pages/RiskDirectory/RiskDirectory';
import SimulationLab from './pages/SimulationLab/SimulationLab';
import SystemHealth from './pages/SystemHealth/SystemHealth';
import XAIDashboard from './pages/XAIDashboard/XAIDashboard';

function AppProviders() {
  return (
    <AuthProvider>
      <NotificationProvider>
        <AppRoutes />
      </NotificationProvider>
    </AuthProvider>
  );
}

function AppRoutes() {
  const { isLoading, token, user } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="app-splash">
        <div className="app-splash__panel">
          <span className="app-badge">
            <img alt="SentinelAI logo" className="app-badge__logo" src="/logo.svg" />
            SentinelAI
          </span>
          <h1>Preparing your fraud intelligence workspace</h1>
          <p>Loading authentication, notifications, and the latest monitoring context.</p>
        </div>
      </div>
    );
  }

  const requireAuth = (element) => {
    if (!token || !user) {
      return <Navigate replace to="/auth" state={{ from: location }} />;
    }
    return element;
  };

  return (
    <Routes>
      <Route path="/" element={<Navigate replace to={token ? '/dashboard' : '/auth'} />} />
      <Route path="/auth" element={token ? <Navigate replace to="/dashboard" /> : <Auth />} />
      <Route path="/" element={requireAuth(<AppLayout />)}>
        <Route path="dashboard" element={<RoleDashboard />} />
        <Route path="data-ingestion" element={<DataIngestion />} />
        <Route path="dataset-history" element={<DatasetHistory />} />
        <Route path="analytics" element={<Analytics />} />
        <Route path="risk-directory" element={<RiskDirectory />} />
        <Route path="customer-360" element={<Customer360 />} />
        <Route path="xai-dashboard" element={<XAIDashboard />} />
        <Route path="live-monitoring" element={<LiveMonitoring />} />
        <Route path="alert-center" element={<AlertCenter />} />
        <Route path="action-center" element={<ActionCenter />} />
        <Route path="case-management" element={<CaseManagement />} />
        <Route path="audit-logs" element={<AuditLogs />} />
        <Route path="graph-insights" element={<GraphInsights />} />
        <Route path="simulation-lab" element={<SimulationLab />} />
        <Route path="model-registry" element={<ModelRegistry />} />
        <Route path="reports-center" element={<ReportsCenter />} />
        <Route path="system-health" element={<SystemHealth />} />
        <Route path="admin-approvals" element={<AdminApprovals />} />
        <Route path="profile" element={<Profile />} />
      </Route>
      <Route path="*" element={<Navigate replace to={token ? '/dashboard' : '/auth'} />} />
    </Routes>
  );
}

function RoleDashboard() {
  const { user } = useAuth();

  if (user?.role === 'admin') {
    return <AdminDashboard />;
  }

  if (user?.role === 'analyst') {
    return <AnalystDashboard />;
  }

  return <ViewerDashboard />;
}

function App() {
  return <AppProviders />;
}

export default App;
