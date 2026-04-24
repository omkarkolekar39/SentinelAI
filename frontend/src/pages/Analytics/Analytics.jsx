import { useEffect, useMemo, useRef, useState } from 'react';

import FeatureImpactChart from '../../components/Charts/FeatureImpactChart';
import RiskDistributionChart from '../../components/Charts/RiskDistributionChart';
import ScatterRiskChart from '../../components/Charts/ScatterRiskChart';
import SignalLineChart from '../../components/Charts/SignalLineChart';
import RiskTable from '../../components/Dashboard/RiskTable';
import AppIcon from '../../components/UI/AppIcon';
import StatCard from '../../components/UI/StatCard';
import { useDashboardData } from '../../hooks/useDashboardData';
import './Analytics.css';

const MAX_CHART_POINTS = 400;
const TAB_PAGE_SIZE = 50;

const analyticsTabs = [
  {
    key: 'hybrid',
    label: 'Hybrid Risk Engine',
    tone: 'high',
  },
  {
    key: 'autoencoder',
    label: 'Autoencoder',
    tone: 'medium',
  },
  {
    key: 'isolation_forest',
    label: 'Isolation Forest',
    tone: 'low',
  },
];

const tabMetricConfig = {
  hybrid: {
    key: 'risk_score',
    label: 'Hybrid Risk',
    description: 'Final hybrid model risk score used for operational ranking.',
    formatter: (value) => `${Number(value || 0).toFixed(2)}/100`,
  },
  autoencoder: {
    key: 'ae_loss',
    label: 'AE Loss',
    description: 'Autoencoder reconstruction loss used to surface abnormal behavior.',
    formatter: (value) => Number(value || 0).toFixed(4),
  },
  isolation_forest: {
    key: 'if_score',
    label: 'IF Score',
    description: 'Isolation Forest anomaly score used to rank outlier intensity.',
    formatter: (value) => Number(value || 0).toFixed(4),
  },
};

function sampleRecords(records, maxPoints = MAX_CHART_POINTS) {
  if (records.length <= maxPoints) {
    return records;
  }
  const step = Math.ceil(records.length / maxPoints);
  return records.filter((_, index) => index % step === 0).slice(0, maxPoints);
}

function rollingAverage(records, key, windowSize = 12) {
  return records.map((item, index) => {
    const window = records.slice(Math.max(0, index - windowSize + 1), index + 1);
    const average = window.reduce((total, entry) => total + Number(entry[key] || 0), 0) / window.length;
    return {
      xLabel: `${index + 1}`,
      y: average,
      label: item.account_id,
    };
  });
}

function averageFor(records, key) {
  if (!records.length) {
    return 0;
  }
  return records.reduce((total, item) => total + Number(item[key] || 0), 0) / records.length;
}

function Analytics() {
  const { summary, charts, latestResults, error } = useDashboardData();
  const [accountQuery, setAccountQuery] = useState('');
  const [selectedAccount, setSelectedAccount] = useState('');
  const [activeTab, setActiveTab] = useState('hybrid');
  const [windowMode, setWindowMode] = useState('sampled');
  const [rangeStart, setRangeStart] = useState(1);
  const [rangeEnd, setRangeEnd] = useState(MAX_CHART_POINTS);
  const [visibleCount, setVisibleCount] = useState(TAB_PAGE_SIZE);
  const loadMoreRef = useRef(null);

  const records = useMemo(() => latestResults?.records || [], [latestResults]);
  const totalRecords = records.length;

  useEffect(() => {
    if (!selectedAccount && records[0]) {
      setSelectedAccount(records[0].account_id);
      setAccountQuery(records[0].account_id);
    }
  }, [records, selectedAccount]);

  useEffect(() => {
    setRangeStart(1);
    setRangeEnd(Math.min(totalRecords || MAX_CHART_POINTS, MAX_CHART_POINTS));
  }, [totalRecords]);

  useEffect(() => {
    setVisibleCount(TAB_PAGE_SIZE);
  }, [activeTab]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setVisibleCount((previous) => previous + TAB_PAGE_SIZE);
        }
      },
      { threshold: 0.2 },
    );

    if (loadMoreRef.current) {
      observer.observe(loadMoreRef.current);
    }

    return () => observer.disconnect();
  }, [activeTab]);

  const chartWindowMeta = useMemo(() => {
    if (!records.length) {
      return {
        sourceRecords: [],
        chartRecords: [],
        modeLabel: 'No dataset loaded',
      };
    }

    if (windowMode === 'range') {
      const start = Math.max(1, Math.min(rangeStart || 1, records.length));
      const end = Math.max(start, Math.min(rangeEnd || start, records.length));
      const slice = records.slice(start - 1, end);
      const sampledSlice = sampleRecords(slice);
      return {
        sourceRecords: slice,
        chartRecords: sampledSlice,
        modeLabel:
          slice.length > MAX_CHART_POINTS
            ? `Showing record ${start} to ${end} with sampled plotting for stability`
            : `Showing record ${start} to ${end}`,
      };
    }

    const sampledRecords = sampleRecords(records);
    return {
      sourceRecords: records,
      chartRecords: sampledRecords,
      modeLabel:
        records.length > MAX_CHART_POINTS
          ? `Sampled ${sampledRecords.length} points from ${records.length} records`
          : `Showing all ${records.length} records`,
    };
  }, [rangeEnd, rangeStart, records, windowMode]);

  const chartRecords = chartWindowMeta.chartRecords;

  const accountMatches = useMemo(() => {
    const query = accountQuery.trim().toLowerCase();
    if (!query) {
      return records.slice(0, 8);
    }
    return records
      .filter(
        (item) =>
          item.account_id.toLowerCase().includes(query) ||
          item.transaction_id.toLowerCase().includes(query),
      )
      .slice(0, 8);
  }, [accountQuery, records]);

  const selectedRecord =
    records.find((item) => item.account_id === selectedAccount) ||
    records.find((item) => item.account_id === accountQuery) ||
    null;

  const autoencoderSeries = useMemo(
    () =>
      chartRecords.map((item, index) => ({
        xLabel: `${index + 1}`,
        y: Number(item.ae_loss || 0),
        label: item.account_id,
        riskCategory: item.risk_category,
      })),
    [chartRecords],
  );

  const isolationSeries = useMemo(
    () =>
      chartRecords.map((item, index) => ({
        xLabel: `${index + 1}`,
        y: Number(item.if_score || 0),
        label: item.account_id,
        riskCategory: item.risk_category,
      })),
    [chartRecords],
  );

  const hybridSeries = useMemo(
    () =>
      chartRecords.map((item, index) => ({
        xLabel: `${index + 1}`,
        y: Number(item.risk_score || 0),
        label: item.account_id,
        riskCategory: item.risk_category,
      })),
    [chartRecords],
  );

  const hybridAverageSeries = useMemo(() => rollingAverage(chartRecords, 'risk_score'), [chartRecords]);

  const scatterPoints = useMemo(
    () =>
      chartRecords.map((item) => ({
        x: Number(item.if_score || 0),
        y: Number(item.ae_loss || 0),
        riskScore: Number(item.risk_score || 0),
        riskCategory: item.risk_category,
        label: `${item.account_id} / ${item.transaction_id}`,
      })),
    [chartRecords],
  );

  const tabbedRecords = useMemo(
    () => ({
      hybrid: [...records].sort((left, right) => Number(right.risk_score || 0) - Number(left.risk_score || 0)),
      autoencoder: [...records].sort((left, right) => Number(right.ae_loss || 0) - Number(left.ae_loss || 0)),
      isolation_forest: [...records].sort((left, right) => Number(right.if_score || 0) - Number(left.if_score || 0)),
    }),
    [records],
  );

  const activeTabMeta = analyticsTabs.find((item) => item.key === activeTab) || analyticsTabs[0];
  const activeMetric = tabMetricConfig[activeTab] || tabMetricConfig.hybrid;
  const activeTabRecords = tabbedRecords[activeTab] || [];
  const visibleTabRecords = activeTabRecords.slice(0, visibleCount);
  const hasMoreTabRecords = visibleCount < activeTabRecords.length;
  const topTabRecord = activeTabRecords[0] || null;
  const tabHighRiskCount = activeTabRecords.filter((item) => item.risk_category === 'High Risk').length;
  const tabAverageValue = averageFor(activeTabRecords, activeMetric.key);

  function renderActiveTabChart() {
    if (activeTab === 'autoencoder') {
      return (
        <SignalLineChart
          chartLabel="Autoencoder reconstruction loss across the selected chart window"
          emptyMessage="Upload a dataset to render the Autoencoder chart."
          series={[
            {
              label: 'AE Loss',
              color: 'var(--accent-blue)',
              fill: 'rgba(44, 127, 255, 0.12)',
              data: autoencoderSeries,
            },
          ]}
          xLabel="Record sequence"
          yLabel="Reconstruction loss"
        />
      );
    }

    if (activeTab === 'isolation_forest') {
      return (
        <SignalLineChart
          chartLabel="Isolation Forest outlier score across the selected chart window"
          emptyMessage="Upload a dataset to render the Isolation Forest chart."
          series={[
            {
              label: 'IF Score',
              color: 'var(--accent-yellow)',
              fill: 'rgba(239, 182, 48, 0.16)',
              data: isolationSeries,
            },
          ]}
          xLabel="Record sequence"
          yLabel="Isolation Forest score"
        />
      );
    }

    return (
      <SignalLineChart
        chartLabel="Hybrid risk score with a rolling average for smoother trend detection"
        emptyMessage="Upload a dataset to render the hybrid risk chart."
        series={[
          {
            label: 'Hybrid Risk',
            color: 'var(--accent-blue)',
            fill: 'rgba(44, 127, 255, 0.1)',
            data: hybridSeries,
          },
          {
            label: 'Rolling Average',
            color: 'var(--accent-green)',
            data: hybridAverageSeries,
          },
        ]}
        thresholds={[
          { label: 'High Threshold', value: summary?.high_threshold || 75, color: 'var(--accent-red)' },
          { label: 'Medium Threshold', value: summary?.medium_threshold || 45, color: 'var(--accent-yellow)' },
        ]}
        xLabel="Record sequence"
        yLabel="Hybrid risk score"
      />
    );
  }

  return (
    <div className="page">
      <section className="page__header">
        <div>
          <span className="page__eyebrow">Analytics</span>
          <h1 className="page__title">Tabbed model analytics with sampled charts and record-range control</h1>
          <p className="page__subtitle">
            Analytics now uses model-specific tabs like the Risk Directory. Large datasets are sampled automatically for
            charts, and you can switch to a manual record range when you want to inspect a specific section of the file.
          </p>
        </div>
      </section>

      {error ? <div className="status-chip status-chip--danger">{error}</div> : null}

      <section className="page-grid page-grid--4">
        <StatCard accent="var(--accent-blue)" description="Dataset-wide processed rows." label="Transactions" value={summary?.total_transactions || 0} />
        <StatCard accent="var(--accent-red)" description="High risk users above the selected threshold." label="High Risk" value={summary?.high_risk_accounts || 0} />
        <StatCard accent="var(--accent-yellow)" description="Medium risk users between thresholds." label="Medium Risk" value={summary?.medium_risk_accounts || 0} />
        <StatCard
          accent="var(--accent-green)"
          description={chartWindowMeta.modeLabel}
          label="Chart Window"
          value={`${chartRecords.length}/${totalRecords || 0}`}
        />
      </section>

      <section className="glass-card analytics__controls-card">
        <div className="analytics__controls-header">
          <div>
            <h3 className="section-title">Chart Window Controls</h3>
            <p className="section-copy">Choose automatic sampling for very large datasets or switch to a manual record range.</p>
          </div>
          <span className="status-chip status-chip--neutral">{chartWindowMeta.modeLabel}</span>
        </div>

        <div className="analytics__window-controls">
          <div className="analytics__window-toggle">
            <button
              className={`analytics__window-button ${windowMode === 'sampled' ? 'analytics__window-button--active' : ''}`}
              onClick={() => setWindowMode('sampled')}
              type="button"
            >
              Sample Large Dataset
            </button>
            <button
              className={`analytics__window-button ${windowMode === 'range' ? 'analytics__window-button--active' : ''}`}
              onClick={() => setWindowMode('range')}
              type="button"
            >
              Choose Record Range
            </button>
          </div>

          <div className="analytics__range-inputs">
            <label>
              <span>From Record</span>
              <input
                className="input-field"
                disabled={windowMode !== 'range'}
                max={Math.max(totalRecords, 1)}
                min="1"
                onChange={(event) => setRangeStart(Number(event.target.value))}
                type="number"
                value={rangeStart}
              />
            </label>
            <label>
              <span>To Record</span>
              <input
                className="input-field"
                disabled={windowMode !== 'range'}
                max={Math.max(totalRecords, 1)}
                min={Math.max(1, rangeStart)}
                onChange={(event) => setRangeEnd(Number(event.target.value))}
                type="number"
                value={rangeEnd}
              />
            </label>
          </div>
        </div>
      </section>

      <section className="page-grid page-grid--2">
        <div className="glass-card analytics__signal-card">
          <div className="analytics__signal-header">
            <div>
              <h3 className="section-title">Risk Distribution by Category</h3>
              <p className="metric-copy">X-axis: risk category • Y-axis: number of accounts in the latest dataset</p>
            </div>
            <span className="status-chip status-chip--neutral">Legend: red high • amber medium • green low</span>
          </div>
          <RiskDistributionChart distribution={charts?.risk_distribution} />
        </div>

        <div className="glass-card analytics__signal-card">
          <div className="analytics__signal-header">
            <div>
              <h3 className="section-title">Isolation Forest vs Autoencoder Scatter</h3>
              <p className="metric-copy">X-axis: Isolation Forest score • Y-axis: Autoencoder loss • Dot size: hybrid risk score</p>
            </div>
            <span className="status-chip status-chip--warning">{chartWindowMeta.modeLabel}</span>
          </div>
          <ScatterRiskChart
            chartLabel="Relationship between outlier score, reconstruction loss, and final risk"
            points={scatterPoints}
            xLabel="Isolation Forest score"
            yLabel="Autoencoder loss"
            emptyMessage="Upload a dataset to render the scatter plot."
          />
        </div>
      </section>

      <section className="glass-card analytics__tabs-shell">
        <div className="analytics__tabs">
          {analyticsTabs.map((tab) => (
            <button
              key={tab.key}
              className={`analytics__tab analytics__tab--${tab.tone} ${activeTab === tab.key ? 'analytics__tab--active' : ''}`}
              onClick={() => setActiveTab(tab.key)}
              type="button"
            >
              <strong>{tab.label}</strong>
              <span>{(tabbedRecords[tab.key] || []).length} records</span>
            </button>
          ))}
        </div>

          <div className={`analytics__tab-panel analytics__tab-panel--${activeTabMeta.tone}`}>
          <div className="analytics__signal-header">
            <div>
              <h3 className="section-title">{activeTabMeta.label}</h3>
              <p className="metric-copy">
                {activeTab === 'hybrid'
                  ? 'Hybrid risk-score flow with moving average and threshold overlays.'
                  : activeTab === 'autoencoder'
                    ? 'Autoencoder reconstruction loss by record sequence.'
                    : 'Isolation Forest outlier score by record sequence.'}
              </p>
            </div>
            <span className="status-chip status-chip--neutral">
              Showing {Math.min(visibleTabRecords.length, activeTabRecords.length)} of {activeTabRecords.length} ranked records
            </span>
          </div>

          <div className="analytics__detail-metrics">
            <StatCard
              accent="var(--accent-blue)"
              description={activeMetric.description}
              label={`Top ${activeMetric.label}`}
              value={topTabRecord ? activeMetric.formatter(topTabRecord[activeMetric.key]) : '--'}
            />
            <StatCard
              accent="var(--accent-yellow)"
              description={`Average ${activeMetric.label.toLowerCase()} across this analytics tab.`}
              label={`Avg ${activeMetric.label}`}
              value={activeMetric.formatter(tabAverageValue)}
            />
            <StatCard
              accent="var(--accent-red)"
              description="Rows in this ranking that currently fall into the High Risk band."
              label="High Risk Rows"
              value={tabHighRiskCount}
            />
          </div>

          {renderActiveTabChart()}

          <RiskTable
            compact
            metricColumn={{
              key: activeMetric.key,
              label: activeMetric.label,
              format: activeMetric.formatter,
            }}
            records={visibleTabRecords}
          />

          {hasMoreTabRecords ? (
            <div ref={loadMoreRef} className="analytics__load-more">
              Loading the next ranked records in this analytics tab...
            </div>
          ) : (
            <div className="analytics__load-more analytics__load-more--complete">All ranked records for this analytics tab are visible.</div>
          )}
        </div>
      </section>

      <section className="page-grid page-grid--2">
        <div className="glass-card analytics__signal-card">
          <div className="analytics__signal-header">
            <div>
              <h3 className="section-title">Risk Detail Explorer</h3>
              <p className="metric-copy">Search by account or transaction to inspect why a specific account carries its current risk score.</p>
            </div>
            {selectedRecord ? <span className="status-chip status-chip--danger">{selectedRecord.risk_category}</span> : null}
          </div>

          <div className="analytics__search-panel">
            <div className="analytics__search-input">
              <AppIcon name="search" size={18} />
              <input
                className="input-field"
                onChange={(event) => setAccountQuery(event.target.value)}
                placeholder="Search account id or transaction id"
                type="text"
                value={accountQuery}
              />
            </div>

            <div className="analytics__match-list">
              {accountMatches.map((item) => (
                <button
                  key={`${item.account_id}-${item.transaction_id}`}
                  className={`analytics__match-chip ${selectedRecord?.account_id === item.account_id ? 'analytics__match-chip--active' : ''}`}
                  onClick={() => {
                    setSelectedAccount(item.account_id);
                    setAccountQuery(item.account_id);
                  }}
                  type="button"
                >
                  <strong>{item.account_id}</strong>
                  <span>{item.transaction_id}</span>
                </button>
              ))}
            </div>
          </div>

          {selectedRecord ? (
            <div className="analytics__detail-metrics">
              <StatCard accent="var(--accent-red)" description="Final account risk score." label="Risk Score" value={selectedRecord.risk_score} />
              <StatCard accent="var(--accent-blue)" description="Autoencoder reconstruction loss." label="AE Loss" value={selectedRecord.ae_loss} />
              <StatCard accent="var(--accent-yellow)" description="Isolation Forest outlier score." label="IF Score" value={selectedRecord.if_score} />
            </div>
          ) : null}
        </div>

        <div className="glass-card analytics__signal-card">
          <div className="analytics__signal-header">
            <div>
              <h3 className="section-title">Why This Account Is Risky</h3>
              <p className="metric-copy">X-axis: contribution magnitude • Y-axis: top features pushing this account’s explanation profile.</p>
            </div>
            {selectedRecord ? <span className="status-chip status-chip--warning">{selectedRecord.account_id}</span> : null}
          </div>
          <FeatureImpactChart
            chartLabel="Top explanation drivers for the selected account"
            contributions={selectedRecord?.explanation || []}
            emptyMessage="Search for an account with explanation data to render this chart."
            xLabel="Contribution magnitude"
            yLabel="Top feature drivers"
          />
        </div>
      </section>
    </div>
  );
}

export default Analytics;
