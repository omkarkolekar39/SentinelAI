import { useEffect, useRef, useState } from 'react';
import { Outlet } from 'react-router-dom';

import { appendDatasetRows, uploadDataset } from '../../api/dataEndpoints';
import { useAuth } from '../../hooks/useAuth';
import { useNotifications } from '../../hooks/useNotifications';
import { useWebsocket } from '../../hooks/useWebsocket';
import { setStoredDatasetSummary } from '../../store/datasetStore';
import {
  getLockedDatasetSession,
  patchLockedDatasetSession,
  subscribeLockedDatasetSession,
} from '../../store/datasetSyncStore';
import { buildCsvAppendPayloads, buildCsvDiff, getCsvRowCount } from '../../utils/csvSync';
import Footer from './Footer';
import Navbar from './Navbar';
import Sidebar from './Sidebar';

const SIDEBAR_STATE_KEY = 'sentinelai.sidebar-collapsed';

function AppLayout() {
  const { token } = useAuth();
  const { refreshNotifications } = useNotifications();
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => localStorage.getItem(SIDEBAR_STATE_KEY) === 'true');
  const [lockedDatasetSession, setLockedDatasetSessionState] = useState(() => getLockedDatasetSession());
  const syncInFlightRef = useRef(false);

  useWebsocket(
    () => {
      refreshNotifications();
    },
    Boolean(token),
  );

  useEffect(() => {
    localStorage.setItem(SIDEBAR_STATE_KEY, String(isSidebarCollapsed));
  }, [isSidebarCollapsed]);

  useEffect(() => subscribeLockedDatasetSession(setLockedDatasetSessionState), []);

  useEffect(() => {
    if (!token || !lockedDatasetSession?.liveSyncEnabled || !lockedDatasetSession?.fileHandle) {
      return undefined;
    }

    let isMounted = true;

    async function syncLockedDataset() {
      const activeSession = getLockedDatasetSession();
      if (!activeSession?.fileHandle || syncInFlightRef.current) {
        return;
      }

      syncInFlightRef.current = true;
      patchLockedDatasetSession({
        isSyncing: true,
        syncError: '',
      });

      try {
        const permissionState = activeSession.fileHandle.queryPermission
          ? await activeSession.fileHandle.queryPermission({ mode: 'read' })
          : 'granted';

        if (permissionState === 'denied') {
          patchLockedDatasetSession({
            isSyncing: false,
            liveSyncEnabled: false,
            syncError: 'Live sync access was denied for the locked dataset file.',
          });
          return;
        }

        if (permissionState === 'prompt' && activeSession.fileHandle.requestPermission) {
          const requestedPermission = await activeSession.fileHandle.requestPermission({ mode: 'read' });
          if (requestedPermission !== 'granted') {
            patchLockedDatasetSession({
              isSyncing: false,
              liveSyncEnabled: false,
              syncError: 'Live sync permission was not granted for the locked dataset file.',
            });
            return;
          }
        }

        const latestFile = await activeSession.fileHandle.getFile();
        if (
          latestFile.lastModified === activeSession.lastModified &&
          latestFile.size === activeSession.fileSize
        ) {
          patchLockedDatasetSession({
            isSyncing: false,
          });
          return;
        }

        const latestText = await latestFile.text();
        const diff = buildCsvDiff(activeSession.lastCsvText || '', latestText);

        if (!diff.hasChanges) {
          patchLockedDatasetSession({
            isSyncing: false,
            lastModified: latestFile.lastModified,
            fileSize: latestFile.size,
            lastCsvText: latestText,
            rowCount: getCsvRowCount(latestText),
          });
          return;
        }

        let response;
        let syncStatus = '';

        if (!activeSession.datasetId) {
          patchLockedDatasetSession({
            isSyncing: false,
            lastModified: latestFile.lastModified,
            fileSize: latestFile.size,
            lastCsvText: latestText,
            rowCount: getCsvRowCount(latestText),
            syncError: '',
            syncStatus:
              diff.mode === 'append'
                ? `${diff.addedRowCount} new locked row${diff.addedRowCount === 1 ? '' : 's'} detected. Run Begin Analytics to score the latest snapshot.`
                : 'Locked dataset content changed. Run Begin Analytics to score the refreshed dataset snapshot.',
            lastSyncedAt: new Date().toISOString(),
          });
          return;
        }

        if (diff.mode === 'append') {
          const appendPayloads = buildCsvAppendPayloads(diff);
          for (const csvText of appendPayloads) {
            response = await appendDatasetRows({
              csvText,
              filename: latestFile.name,
              highThreshold: activeSession.highThreshold,
              mediumThreshold: activeSession.mediumThreshold,
              includeExplanations: activeSession.includeExplanations,
            });
            setStoredDatasetSummary(response);
          }
          syncStatus = `${appendPayloads.length} new row${appendPayloads.length === 1 ? '' : 's'} analysed one by one and streamed into monitoring.`;
        } else {
          response = await uploadDataset({
            file: latestFile,
            highThreshold: activeSession.highThreshold,
            mediumThreshold: activeSession.mediumThreshold,
            includeExplanations: activeSession.includeExplanations,
          });
          setStoredDatasetSummary(response);
          syncStatus = 'Existing dataset rows changed, so the full dataset was re-analysed and refreshed.';
        }

        if (!isMounted) {
          return;
        }

        patchLockedDatasetSession({
          datasetId: response.dataset_id,
          lastCsvText: latestText,
          lastModified: latestFile.lastModified,
          fileSize: latestFile.size,
          rowCount: getCsvRowCount(latestText),
          isSyncing: false,
          syncError: '',
          syncStatus,
          lastSyncedAt: new Date().toISOString(),
        });
      } catch (error) {
        if (!isMounted) {
          return;
        }
        patchLockedDatasetSession({
          isSyncing: false,
          syncError: error.response?.data?.detail || error.message || 'Unable to sync locked dataset changes.',
        });
      } finally {
        syncInFlightRef.current = false;
      }
    }

    syncLockedDataset();
    const interval = setInterval(syncLockedDataset, 3500);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [
    lockedDatasetSession?.datasetId,
    lockedDatasetSession?.fileHandle,
    lockedDatasetSession?.highThreshold,
    lockedDatasetSession?.includeExplanations,
    lockedDatasetSession?.liveSyncEnabled,
    lockedDatasetSession?.mediumThreshold,
    token,
  ]);

  return (
    <div className={`app-shell ${isSidebarCollapsed ? 'app-shell--sidebar-collapsed' : ''}`}>
      <aside className="app-shell__sidebar">
        <Sidebar isCollapsed={isSidebarCollapsed} onToggleCollapse={() => setIsSidebarCollapsed((value) => !value)} />
      </aside>
      <header className="app-shell__navbar">
        <Navbar isSidebarCollapsed={isSidebarCollapsed} onToggleSidebar={() => setIsSidebarCollapsed((value) => !value)} />
      </header>
      <main className="app-shell__content">
        <div className="app-shell__page">
          <Outlet />
        </div>
        <Footer />
      </main>
    </div>
  );
}

export default AppLayout;
