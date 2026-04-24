let lockedDatasetSession = null;

const listeners = new Set();

function emitChange() {
  for (const listener of listeners) {
    listener(lockedDatasetSession);
  }
  window.dispatchEvent(
    new CustomEvent('sentinelai:locked-dataset-updated', {
      detail: lockedDatasetSession,
    }),
  );
}

export function getLockedDatasetSession() {
  return lockedDatasetSession;
}

export function setLockedDatasetSession(session) {
  lockedDatasetSession = session;
  emitChange();
}

export function patchLockedDatasetSession(patch) {
  if (!lockedDatasetSession) {
    return;
  }

  lockedDatasetSession = {
    ...lockedDatasetSession,
    ...patch,
  };
  emitChange();
}

export function clearLockedDatasetSession() {
  lockedDatasetSession = null;
  emitChange();
}

export function subscribeLockedDatasetSession(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
