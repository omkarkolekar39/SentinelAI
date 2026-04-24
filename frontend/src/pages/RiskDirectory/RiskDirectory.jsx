import { useEffect, useMemo, useRef, useState } from 'react';

import { getRiskDirectoryData } from '../../api/mlEndpoints';
import RiskTable from '../../components/Dashboard/RiskTable';
import './RiskDirectory.css';

const tabConfig = [
  { key: 'high_risk', label: 'High Risk Users', tone: 'high' },
  { key: 'medium_risk', label: 'Medium Risk Users', tone: 'medium' },
  { key: 'low_risk', label: 'Low Risk Users', tone: 'low' },
];

const PAGE_SIZE = 50;

function RiskDirectory() {
  const [directory, setDirectory] = useState({ high_risk: [], medium_risk: [], low_risk: [] });
  const [activeTab, setActiveTab] = useState('high_risk');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [error, setError] = useState('');
  const loadMoreRef = useRef(null);

  useEffect(() => {
    getRiskDirectoryData()
      .then(setDirectory)
      .catch((requestError) => setError(requestError.response?.data?.detail || 'Unable to load risk directory.'));
  }, []);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [activeTab]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisibleCount((previous) => previous + PAGE_SIZE);
        }
      },
      { threshold: 0.2 },
    );

    if (loadMoreRef.current) {
      observer.observe(loadMoreRef.current);
    }

    return () => observer.disconnect();
  }, [activeTab]);

  const activeRecords = useMemo(() => directory[activeTab] || [], [activeTab, directory]);
  const visibleRecords = useMemo(() => activeRecords.slice(0, visibleCount), [activeRecords, visibleCount]);
  const hasMore = visibleCount < activeRecords.length;
  const activeTabMeta = tabConfig.find((item) => item.key === activeTab) || tabConfig[0];

  return (
    <div className="page">
      <section className="page__header">
        <div>
          <span className="page__eyebrow">Risk Directory</span>
          <h1 className="page__title">Operational risk lanes with tabbed browsing and progressive record loading</h1>
          <p className="page__subtitle">
            Switch between high, medium, and low-risk tabs. Each tab renders a limited slice first, then loads the next
            records as you scroll so large datasets stay stable.
          </p>
        </div>
      </section>

      {error ? <div className="status-chip status-chip--danger">{error}</div> : null}

      <section className="glass-card risk-directory__tabs-shell">
        <div className="risk-directory__tabs">
          {tabConfig.map((tab) => (
            <button
              key={tab.key}
              className={`risk-directory__tab risk-directory__tab--${tab.tone} ${activeTab === tab.key ? 'risk-directory__tab--active' : ''}`}
              onClick={() => setActiveTab(tab.key)}
              type="button"
            >
              <strong>{tab.label}</strong>
              <span>{(directory[tab.key] || []).length} records</span>
            </button>
          ))}
        </div>

        <div className={`risk-directory__panel risk-directory__panel--${activeTabMeta.tone}`}>
          <div className="risk-directory__panel-header">
            <div>
              <h3 className="section-title">{activeTabMeta.label}</h3>
              <p className="section-copy">
                Showing {Math.min(visibleRecords.length, activeRecords.length)} of {activeRecords.length} records in this tab.
              </p>
            </div>
            <span className={`status-chip status-chip--${activeTabMeta.tone === 'low' ? 'success' : activeTabMeta.tone === 'medium' ? 'warning' : 'danger'}`}>
              {activeRecords.length} total
            </span>
          </div>

          <RiskTable compact records={visibleRecords} />

          {hasMore ? (
            <div ref={loadMoreRef} className="risk-directory__load-more">
              Loading the next set of records as you scroll...
            </div>
          ) : (
            <div className="risk-directory__load-more risk-directory__load-more--complete">All records for this risk band are visible.</div>
          )}
        </div>
      </section>
    </div>
  );
}

export default RiskDirectory;
