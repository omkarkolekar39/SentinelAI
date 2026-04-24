import { useEffect, useMemo, useState } from 'react';

import { getLatestResults } from '../../api/dataEndpoints';
import { getSimulation } from '../../api/mlEndpoints';
import './SimulationLab.css';

function SimulationLab() {
  const [records, setRecords] = useState([]);
  const [accountId, setAccountId] = useState('');
  const [feature, setFeature] = useState('');
  const [delta, setDelta] = useState(5);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    getLatestResults()
      .then((response) => {
        const nextRecords = response.records || [];
        setRecords(nextRecords);
        if (nextRecords[0]) {
          setAccountId(nextRecords[0].account_id);
          const firstFeature = Object.keys(nextRecords[0].features || {})[0] || '';
          setFeature(firstFeature);
        }
      })
      .catch((requestError) => setError(requestError.response?.data?.detail || 'Unable to load records for simulation.'));
  }, []);

  const featureOptions = useMemo(() => {
    const record = records.find((item) => item.account_id === accountId);
    return Object.keys(record?.features || {});
  }, [records, accountId]);

  async function runSimulation(event) {
    event.preventDefault();
    try {
      const response = await getSimulation({
        account_id: accountId,
        adjustments: { [feature]: Number(delta) },
      });
      setResult(response);
    } catch (requestError) {
      setError(requestError.response?.data?.detail || 'Unable to run simulation.');
    }
  }

  return (
    <div className="page">
      <section className="page__header">
        <div>
          <span className="page__eyebrow">Simulation Lab</span>
          <h1 className="page__title">What-if analysis for feature shifts and simulated risk movement</h1>
          <p className="page__subtitle">Test how a feature change could move an account’s risk score before taking operational action.</p>
        </div>
      </section>

      {error ? <div className="status-chip status-chip--danger">{error}</div> : null}

      <section className="page-grid page-grid--2">
        <form className="glass-card simulation-lab__form" onSubmit={runSimulation}>
          <h3 className="section-title">Simulation Inputs</h3>
          <select className="select-field" onChange={(event) => setAccountId(event.target.value)} value={accountId}>
            {records.map((record) => (
              <option key={record.account_id} value={record.account_id}>
                {record.account_id}
              </option>
            ))}
          </select>
          <select className="select-field" onChange={(event) => setFeature(event.target.value)} value={feature}>
            {featureOptions.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
          <input className="input-field" onChange={(event) => setDelta(event.target.value)} type="number" value={delta} />
          <button className="btn" type="submit">
            Run What-If Analysis
          </button>
        </form>

        <div className="glass-card">
          <h3 className="section-title">Simulation Output</h3>
          {result ? (
            <div className="list-stack">
              <p className="section-copy">Base Score: {result.base_risk_score}</p>
              <p className="section-copy">Simulated Score: {result.simulated_risk_score}</p>
              <p className="section-copy">Base Category: {result.base_risk_category}</p>
              <p className="section-copy">Simulated Category: {result.simulated_risk_category}</p>
            </div>
          ) : (
            <div className="empty-state">Run a simulation to see how the score changes.</div>
          )}
        </div>
      </section>
    </div>
  );
}

export default SimulationLab;
