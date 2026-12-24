import { useSyncExternalStore } from "react";

/** Keeps track of what this browser refused to save and what it couldn't read, so the app can say so. */

const unsaved = new Set<string>();
const unreadable = new Set<string>();
const listeners = new Set<() => void>();

function changed(): void {
  // Saves happen while React is updating state, so tell it once that's done.
  queueMicrotask(() => listeners.forEach((listener) => listener()));
}

function mark(set: Set<string>, key: string, on: boolean): void {
  if (set.has(key) === on) {
    return;
  }

  if (on) {
    set.add(key);
  } else {
    set.delete(key);
  }
  changed();
}

export function markSaved(key: string, saved: boolean): void {
  mark(unsaved, key, !saved);
}

export function markReadable(key: string, readable: boolean): void {
  mark(unreadable, key, !readable);
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);

  return () => listeners.delete(listener);
}

/** False while this browser is refusing to save something. */
export function useIsSaved(): boolean {
  return useSyncExternalStore(subscribe, () => unsaved.size === 0);
}

/** False when some saved data couldn't be read. */
export function useIsReadable(): boolean {
  return useSyncExternalStore(subscribe, () => unreadable.size === 0);
}
