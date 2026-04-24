import { useEffect, useState } from 'react';

import { getJobs, getModelRegistry } from '../../api/mlEndpoints';
import { formatDateTime } from '../../utils/formatters';
import './ModelRegistry.css';

function ModelRegistry() {
  const [models, setModels] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([getModelRegistry(), getJobs()])
      .then(([modelsResponse, jobsResponse]) => {
        setModels(modelsResponse);
        setJobs(jobsResponse);
      })
      .catch((requestError) => setError(requestError.response?.data?.detail || 'Unable to load model registry.'));
  }, []);

  return (
    <div className="page">
      <section className="page__header">
        <div>
          <span className="page__eyebrow">Model Registry</span>
          <h1 className="page__title">Model versions, metrics, thresholds, and background job visibility</h1>
          <p className="page__subtitle">Track model bundles created by the fraud engine and see whether retraining jobs are queued, running, or complete.</p>
        </div>
      </section>

      {error ? <div className="status-chip status-chip--danger">{error}</div> : null}

      <section className="page-grid page-grid--2">
        <div className="glass-card">
          <h3 className="section-title">Registered Models</h3>
          <div className="list-stack">
            {models.map((model) => (
              <div key={model.version} className="model-registry__card">
                <strong>{model.version}</strong>
                <span>{formatDateTime(model.created_at)}</span>
                <span>{model.feature_columns.length} feature columns</span>
              </div>
            ))}
          </div>
        </div>
        <div className="glass-card">
          <h3 className="section-title">Background Jobs</h3>
          <div className="list-stack">
            {jobs.length ? (
              jobs.map((job) => (
                <div key={job.job_id} className="model-registry__card">
                  <strong>{job.job_id}</strong>
                  <span>{job.status}</span>
                  <span>{job.detail}</span>
                </div>
              ))
            ) : (
              <div className="empty-state">No background jobs have been created yet.</div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

export default ModelRegistry;
