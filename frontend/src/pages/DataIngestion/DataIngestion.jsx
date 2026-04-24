import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { previewDataset, uploadDataset } from '../../api/dataEndpoints';
import AppIcon from '../../components/UI/AppIcon';
import StatCard from '../../components/UI/StatCard';
import { setStoredDatasetSummary } from '../../store/datasetStore';
import {
  clearLockedDatasetSession,
  getLockedDatasetSession,
  patchLockedDatasetSession,
  setLockedDatasetSession,
  subscribeLockedDatasetSession,
} from '../../store/datasetSyncStore';
import { getCsvRowCount } from '../../utils/csvSync';
import './DataIngestion.css';

const PREVIEW_WINDOW = 6;

function DataIngestion() {
  const navigate = useNavigate();
  const progressTimerRef = useRef(null);
  const fileInputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [liveFileHandle, setLiveFileHandle] = useState(null);
  const [preview, setPreview] = useState(null);
  const [highThreshold, setHighThreshold] = useState(75);
  const [mediumThreshold, setMediumThreshold] = useState(45);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [isLocked, setIsLocked] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [progressLabel, setProgressLabel] = useState('Waiting for dataset');
  const [columnOffset, setColumnOffset] = useState(0);
  const [syncSession, setSyncSession] = useState(() => getLockedDatasetSession());

  const visibleColumns = useMemo(() => {
    if (!preview) {
      return [];
    }
    return preview.detected_columns.slice(columnOffset, columnOffset + PREVIEW_WINDOW);
  }, [columnOffset, preview]);

  useEffect(() => () => clearInterval(progressTimerRef.current), []);
  useEffect(() => subscribeLockedDatasetSession(setSyncSession), []);

  useEffect(() => {
    if (isLocked) {
      patchLockedDatasetSession({
        highThreshold,
        mediumThreshold,
      });
    }
  }, [highThreshold, isLocked, mediumThreshold]);

  useEffect(() => {
    if (!isLocked || !syncSession?.fileHandle || !syncSession?.lastModified) {
      return undefined;
    }

    let isActive = true;

    async function refreshLockedPreview() {
      try {
        const latestFile = await syncSession.fileHandle.getFile();
        if (!isActive) {
          return;
        }

        if (file && latestFile.lastModified === file.lastModified && latestFile.size === file.size) {
          return;
        }

        const response = await previewDataset(latestFile);
        if (!isActive) {
          return;
        }

        setFile(latestFile);
        setPreview(response);
        setColumnOffset((previous) => Math.min(previous, Math.max(0, response.detected_columns.length - PREVIEW_WINDOW)));
        setStatus((currentStatus) => currentStatus || 'Locked dataset preview refreshed from the latest file change.');
      } catch (requestError) {
        if (!isActive) {
          return;
        }
        setError(requestError.response?.data?.detail || requestError.message || 'Unable to refresh the locked dataset preview.');
      }
    }

    refreshLockedPreview();

    return () => {
      isActive = false;
    };
  }, [file, isLocked, syncSession?.fileHandle, syncSession?.lastModified]);

  async function loadPreview(nextFile, successMessage) {
    setPreview(null);
    setResult(null);
    setError('');
    setStatus(successMessage || '');
    setIsLocked(false);
    setColumnOffset(0);
    setProgress(0);
    setProgressLabel('Generating dataset preview');

    if (!nextFile) {
      return;
    }

    setIsPreviewing(true);
    try {
      const response = await previewDataset(nextFile);
      setPreview(response);
      setStatus(successMessage || 'Dataset preview is ready. Lock the dataset to freeze it before setting thresholds.');
      setProgress(18);
      setProgressLabel('Preview ready');
    } catch (requestError) {
      setError(requestError.response?.data?.detail || requestError.message || 'Unable to preview dataset.');
    } finally {
      setIsPreviewing(false);
    }
  }

  async function handleFileSelection(event) {
    const nextFile = event.target.files?.[0] || null;
    setFile(nextFile);
    setLiveFileHandle(null);
    clearLockedDatasetSession();
    await loadPreview(nextFile);
  }

  async function handleLiveSyncSelection() {
    if (!window.showOpenFilePicker) {
      setError('Live dataset sync requires a Chromium browser with the File System Access API.');
      return;
    }

    try {
      const [handle] = await window.showOpenFilePicker({
        multiple: false,
        types: [
          {
            description: 'CSV Dataset',
            accept: {
              'text/csv': ['.csv'],
            },
          },
        ],
      });
      const nextFile = await handle.getFile();
      setLiveFileHandle(handle);
      setFile(nextFile);
      clearLockedDatasetSession();
      await loadPreview(nextFile, 'Live-sync CSV selected. Lock it to enable real-time row analysis after the first run.');
    } catch (requestError) {
      if (requestError?.name !== 'AbortError') {
        setError(requestError.message || 'Unable to open the live-sync picker.');
      }
    }
  }

  async function handleLockDataset() {
    if (!preview || !file) {
      setError('Upload a CSV file first so we can preview and lock it.');
      return;
    }

    let nextHandle = liveFileHandle;
    let nextFile = file;

    if (window.showOpenFilePicker && !nextHandle) {
      setStatus('Choose the same CSV once with live access so new rows can stream into the app automatically.');
      try {
        const [handle] = await window.showOpenFilePicker({
          multiple: false,
          types: [
            {
              description: 'CSV Dataset',
              accept: {
                'text/csv': ['.csv'],
              },
            },
          ],
        });
        nextHandle = handle;
        nextFile = await handle.getFile();
        setLiveFileHandle(handle);
        setFile(nextFile);
        await loadPreview(nextFile, 'Dataset locked source refreshed from the live-sync file handle.');
      } catch (requestError) {
        if (requestError?.name !== 'AbortError') {
          setError(requestError.message || 'Unable to attach the locked dataset to live sync.');
        }
      }
    }

    const nextText = nextHandle ? await nextFile.text() : '';
    setIsLocked(true);
    setLockedDatasetSession({
      datasetId: null,
      fileHandle: nextHandle,
      filename: nextFile.name,
      highThreshold,
      mediumThreshold,
      includeExplanations: true,
      lastCsvText: nextText,
      lastModified: nextFile.lastModified,
      fileSize: nextFile.size,
      rowCount: nextText ? getCsvRowCount(nextText) : preview.total_records,
      liveSyncEnabled: Boolean(nextHandle),
      isSyncing: false,
      syncError: '',
      syncStatus: nextHandle
        ? 'Dataset locked with live sync. New appended rows will be analysed one by one after the initial run, and file edits will refresh the preview immediately.'
        : 'Dataset locked. Use the live-sync picker if you want Excel row additions to appear automatically.',
      lastSyncedAt: null,
    });
    setStatus(
      nextHandle
        ? 'Dataset locked with live sync enabled. File edits now refresh the preview, and after the first analytics run each new row will stream into the app automatically.'
        : 'Dataset locked. Analytics can start now, but real-time row sync needs the live-sync picker.',
    );
  }

  function handleReset() {
    clearInterval(progressTimerRef.current);
    progressTimerRef.current = null;
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    setFile(null);
    setLiveFileHandle(null);
    setPreview(null);
    setResult(null);
    setError('');
    setStatus('');
    setIsLocked(false);
    setIsUploading(false);
    setProgress(0);
    setProgressLabel('Waiting for dataset');
    setColumnOffset(0);
    clearLockedDatasetSession();
  }

  async function handleUpload(event) {
    event.preventDefault();
    if (!file || !preview) {
      setError('Upload a CSV file first so we can preview and validate the dataset.');
      return;
    }
    if (!isLocked) {
      setError('Lock the dataset before starting analytics.');
      return;
    }

    clearInterval(progressTimerRef.current);
    setError('');
    setStatus('');
    setIsUploading(true);
    setProgress(20);
    setProgressLabel('Uploading dataset');
    progressTimerRef.current = setInterval(() => {
      setProgress((previous) => {
        if (previous >= 92) {
          return previous;
        }
        return previous + (previous < 45 ? 2 : 1);
      });
      setProgressLabel((previous) => (previous === 'Uploading dataset' ? previous : 'Analysing full dataset'));
    }, 220);

    try {
      const response = await uploadDataset({
        file,
        highThreshold,
        mediumThreshold,
        onUploadProgress: (eventPayload) => {
          if (!eventPayload.total) {
            return;
          }
          const uploadProgress = Math.min(45, Math.round((eventPayload.loaded / eventPayload.total) * 45));
          setProgress((previous) => Math.max(previous, uploadProgress));
          if (uploadProgress >= 45) {
            setProgressLabel('Analysing full dataset');
          }
        },
      });

      setResult(response);
      setStoredDatasetSummary(response);

      const sourceFile = liveFileHandle ? await liveFileHandle.getFile() : file;
      const sourceText = liveFileHandle ? await sourceFile.text() : '';
      setLockedDatasetSession({
        datasetId: response.dataset_id,
        fileHandle: liveFileHandle,
        filename: sourceFile?.name || file.name,
        highThreshold,
        mediumThreshold,
        includeExplanations: true,
        lastCsvText: sourceText,
        lastModified: sourceFile?.lastModified ?? file.lastModified,
        fileSize: sourceFile?.size ?? file.size,
        rowCount: sourceText ? getCsvRowCount(sourceText) : response.total_records,
        liveSyncEnabled: Boolean(liveFileHandle),
        isSyncing: false,
        syncError: '',
        syncStatus: liveFileHandle
          ? 'Watching the locked dataset for appended rows and live edits.'
          : 'Initial analytics finished. Live row sync is unavailable until a live file handle is attached.',
        lastSyncedAt: new Date().toISOString(),
      });

      clearInterval(progressTimerRef.current);
      progressTimerRef.current = null;
      setProgress(100);
      setProgressLabel('Analysis completed');
      setStatus('Full-dataset analytics finished. Redirecting to Analytics now.');
      window.setTimeout(() => navigate('/analytics'), 500);
    } catch (requestError) {
      clearInterval(progressTimerRef.current);
      progressTimerRef.current = null;
      setError(requestError.response?.data?.detail || requestError.message || 'Upload failed.');
    } finally {
      setIsUploading(false);
    }
  }

  const maxColumnOffset = Math.max(0, (preview?.detected_columns?.length || 0) - PREVIEW_WINDOW);

  return (
    <div className="page">
      <section className="page__header">
        <div>
          <span className="page__eyebrow">Data Ingestion</span>
          <h1 className="page__title">Preview, lock, analyse, and live-sync your dataset row by row</h1>
          <p className="page__subtitle">
            Lock the file once, let preview changes appear in real time, and after the first full run each newly added
            row is analysed one by one without rescoring the entire dataset.
          </p>
        </div>
        <div className="page__actions">
          <Link className="btn-secondary" to="/analytics">
            Jump to Analytics
          </Link>
        </div>
      </section>

      <section className="page-grid page-grid--2">
        <form className="glass-card data-ingestion__form" onSubmit={handleUpload}>
          <div className="data-ingestion__section-header">
            <div>
              <h3 className="section-title">Dataset Workbench</h3>
              <p className="section-copy">Upload a CSV, preview it, lock it, and optionally attach a live-sync file handle so edits and new rows reflect in realtime.</p>
            </div>
            <span className={`status-chip ${isLocked ? 'status-chip--success' : 'status-chip--neutral'}`}>
              {isLocked ? 'Locked' : 'Unlocked'}
            </span>
          </div>

          <label className={`data-ingestion__upload-zone ${isLocked ? 'data-ingestion__upload-zone--locked' : ''}`} htmlFor="csv-upload">
            <input
              accept=".csv"
              disabled={isLocked || isPreviewing || isUploading}
              id="csv-upload"
              onChange={handleFileSelection}
              ref={fileInputRef}
              type="file"
            />
            <span className="data-ingestion__upload-icon">
              <AppIcon name={isLocked ? 'lock' : 'upload'} size={30} />
            </span>
            <strong>{file ? file.name : 'Choose a CSV dataset'}</strong>
            <span>
              {file
                ? `${Math.round(file.size / 1024)} KB selected${isLocked ? ' and locked until reset' : ''}`
                : 'Works with large transaction datasets and supports live file watching when a live-sync handle is attached.'}
            </span>
          </label>

          <div className="action-row">
            <button className="btn-secondary" disabled={!preview || isLocked || isPreviewing || isUploading} onClick={handleLockDataset} type="button">
              <AppIcon name="lock" size={16} />
              Lock Dataset
            </button>
            <button className="btn-secondary" disabled={isLocked || isPreviewing || isUploading} onClick={handleLiveSyncSelection} type="button">
              <AppIcon name="signal" size={16} />
              Pick CSV With Live Sync
            </button>
            <button className="btn-ghost" onClick={handleReset} type="button">
              <AppIcon name="unlock" size={16} />
              Reset
            </button>
          </div>

          <div className={`data-ingestion__threshold-hint ${isLocked ? 'data-ingestion__threshold-hint--active' : ''}`}>
            Threshold tuning appears inside the Data Preview section after the dataset is locked.
          </div>

          {progress > 0 ? (
            <div className="data-ingestion__progress">
              <div className="data-ingestion__progress-copy">
                <strong>{progressLabel}</strong>
                <span>{progress}%</span>
              </div>
              <div className="data-ingestion__progress-track">
                <span className="data-ingestion__progress-bar" style={{ width: `${progress}%` }} />
              </div>
            </div>
          ) : null}

          {status ? <div className="status-chip status-chip--success">{status}</div> : null}
          {error ? <div className="status-chip status-chip--danger">{error}</div> : null}
          {syncSession?.syncStatus && isLocked ? <div className="status-chip status-chip--neutral">{syncSession.syncStatus}</div> : null}
          {syncSession?.syncError && isLocked ? <div className="status-chip status-chip--danger">{syncSession.syncError}</div> : null}

          <button className="btn data-ingestion__submit" disabled={!isLocked || isUploading || isPreviewing} type="submit">
            {isUploading ? 'Analysing whole dataset...' : 'Begin Analytics'}
          </button>
        </form>

        <div className="glass-card">
          <h3 className="section-title">How the staged flow works</h3>
          <div className="list-stack">
            <p className="section-copy">1. Upload or pick the CSV and preview the first rows automatically.</p>
            <p className="section-copy">2. Lock the dataset so thresholds and live sync settings are frozen for the active run.</p>
            <p className="section-copy">3. While locked, file edits refresh the tracked preview and row count automatically.</p>
            <p className="section-copy">4. Start analytics once, then let appended rows stream in one by one through live monitoring.</p>
            <p className="section-copy">5. If older rows change instead of new rows being appended, the app will refresh the full dataset automatically.</p>
          </div>
        </div>
      </section>

      {preview ? (
        <>
          <section className="page-grid page-grid--4">
            <StatCard accent="var(--accent-blue)" description="Rows detected in the uploaded dataset." label="Total Records" value={preview.total_records} />
            <StatCard accent="var(--accent-green)" description="Total columns present in the CSV file." label="Total Columns" value={preview.total_columns} />
            <StatCard accent="var(--accent-yellow)" description="Columns visible in the current preview window." label="Preview Window" value={`${visibleColumns.length}/${preview.total_columns}`} />
            <StatCard accent="var(--accent-red)" description="Dataset state before full analytics begins." label="Lock Status" value={isLocked ? 'Locked' : 'Unlocked'} />
          </section>

          <section className="page-grid page-grid--4">
            <StatCard accent="var(--accent-blue)" description="Whether the app can watch this exact locked file for new rows and edits." label="Live Sync" value={syncSession?.liveSyncEnabled ? 'Enabled' : 'Manual'} />
            <StatCard accent="var(--accent-green)" description="Rows currently tracked inside the locked dataset snapshot." label="Tracked Rows" value={syncSession?.rowCount || preview.total_records} />
            <StatCard accent="var(--accent-yellow)" description="Shows whether the watcher is actively checking for file changes." label="Watcher" value={syncSession?.isSyncing ? 'Syncing' : 'Standing By'} />
            <StatCard accent="var(--accent-red)" description="Latest sync outcome for the locked dataset." label="Last Sync" value={syncSession?.lastSyncedAt ? 'Recent' : 'Pending'} />
          </section>

          <section className="page-grid page-grid--2">
            <div className="glass-card">
              <div className="data-ingestion__section-header">
                <div>
                  <h3 className="section-title">Columns Detected</h3>
                  <p className="section-copy">All column names discovered from the uploaded dataset.</p>
                </div>
                <span className="status-chip status-chip--neutral">{preview.detected_columns.length} columns</span>
              </div>
              <div className="pill-list">
                {preview.detected_columns.map((column) => (
                  <span key={column} className="status-chip status-chip--neutral">
                    {column}
                  </span>
                ))}
              </div>
            </div>

            <div className="glass-card">
              <div className="data-ingestion__section-header">
                <div>
                  <h3 className="section-title">Preview Controls</h3>
                  <p className="section-copy">Tune thresholds here and slide across columns when the dataset is wide.</p>
                </div>
                <span className="status-chip status-chip--warning">
                  {preview.detected_columns.length > PREVIEW_WINDOW ? 'Slider enabled' : 'All columns visible'}
                </span>
              </div>
              <div className="status-chip status-chip--neutral">
                {window.showOpenFilePicker
                  ? 'For CSV files opened in Excel, use Lock Dataset or Pick CSV With Live Sync so the app can watch the exact file and react to saved changes.'
                  : 'Your browser does not expose live file handles, so dataset changes need a manual refresh.'}
              </div>
              <div className="data-ingestion__slider-group">
                <label className={isLocked ? '' : 'data-ingestion__control--disabled'}>
                  <span>High Risk Threshold: {highThreshold}</span>
                  <input
                    disabled={!isLocked}
                    max="100"
                    min={Math.max(mediumThreshold + 1, 2)}
                    onChange={(event) => setHighThreshold(Number(event.target.value))}
                    type="range"
                    value={highThreshold}
                  />
                </label>
                <label className={isLocked ? '' : 'data-ingestion__control--disabled'}>
                  <span>Medium Risk Threshold: {mediumThreshold}</span>
                  <input
                    disabled={!isLocked}
                    max={Math.max(highThreshold - 1, 1)}
                    min="1"
                    onChange={(event) => setMediumThreshold(Number(event.target.value))}
                    type="range"
                    value={mediumThreshold}
                  />
                </label>
              </div>
              <label className={`data-ingestion__column-slider ${maxColumnOffset ? '' : 'data-ingestion__control--disabled'}`}>
                <span>
                  Showing columns {columnOffset + 1} to {Math.min(columnOffset + PREVIEW_WINDOW, preview.detected_columns.length)}
                </span>
                <input
                  disabled={!maxColumnOffset}
                  max={maxColumnOffset}
                  min="0"
                  onChange={(event) => setColumnOffset(Number(event.target.value))}
                  type="range"
                  value={columnOffset}
                />
              </label>
            </div>
          </section>

          <section className="glass-card">
            <div className="data-ingestion__section-header">
              <div>
                <h3 className="section-title">Data Preview</h3>
                <p className="section-copy">Top 10 rows from the dataset with a sliding column window for wide files.</p>
              </div>
              <span className="status-chip status-chip--neutral">{isPreviewing ? 'Preparing preview...' : 'Preview ready'}</span>
            </div>

            <div className="data-ingestion__preview-table">
              <table className="data-table">
                <thead>
                  <tr>
                    {visibleColumns.map((column) => (
                      <th key={column}>{column}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {preview.preview_rows.map((row, index) => (
                    <tr key={`${preview.filename}-${index}`}>
                      {visibleColumns.map((column) => (
                        <td key={`${column}-${index}`}>{String(row[column] ?? '--')}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      ) : null}

      {result ? <div className="status-chip status-chip--success">Analysis finished for dataset {result.dataset_id}.</div> : null}
    </div>
  );
}

export default DataIngestion;
