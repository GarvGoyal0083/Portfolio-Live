import { useSyncExternalStore } from 'react';

// A tiny shared "store" for loading progress (0–100).
// The 3D scene reports milestones (code downloaded → WebGL ready → first frame drawn)
// and the <Loader /> component reads them to fill its progress bar.
let progress = 0;
const listeners = new Set();

export function setLoadProgress(value) {
  if (value <= progress) return; // progress only ever moves forward
  progress = Math.min(100, value);
  listeners.forEach((listener) => listener());
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useLoadProgress() {
  return useSyncExternalStore(subscribe, () => progress);
}
