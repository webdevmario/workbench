/**
 * Storage service for managing localStorage data.
 * All localStorage keys are prefixed with 'wb_' to avoid collisions.
 * This preserves backward compatibility with v1 data format.
 */

import { markReadable, markSaved } from "@/services/storage-status";
import type {
  FeatureToggles,
  Holiday,
  Note,
  NotesMap,
  PtoEntry,
  PtoSettings,
  RunningTimer,
  Task,
  TimeEntry,
} from "@/types";

const KEYS = {
  categories: "wb_categories",
  entries: "wb_timeEntries",
  featureToggles: "wb_featureToggles",
  notes: "wb_notes",
  ptoEntries: "wb_ptoEntries",
  ptoHolidays: "wb_ptoHolidays",
  ptoSettings: "wb_ptoSettings",
  runningTimer: "wb_runningTimer",
  tasks: "wb_tasks",
} as const;

// ── Generic Helpers ──

/** Reads a key. Data that can't be read is copied aside first, because the next save replaces it. */
function getItem<T>(key: string, fallback: T, isRight: (value: unknown) => boolean): T {
  const raw = readText(key);

  if (raw === null) {
    return fallback;
  }

  const value = parse(raw);

  if (isRight(value)) {
    return value as T;
  }

  writeText(copyKey(key), raw);
  markReadable(key, false);

  return fallback;
}

/** The JSON, or undefined when it's damaged. */
function parse(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}

const copyKey = (key: string) => `${key}_unreadable`;
const isObject = (value: unknown): boolean => typeof value === "object" && value !== null;
const isObjectOrNull = (value: unknown) => typeof value === "object";

function getList<T>(key: string, fallback: T[]): T[] {
  return getItem(key, fallback, Array.isArray);
}

/** Null when there's nothing there, or when storage is turned off. */
function readText(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

/** False when this browser refused: its storage can be full or turned off. The app keeps working. */
function writeText(key: string, text: string): boolean {
  try {
    localStorage.setItem(key, text);

    return true;
  } catch (err) {
    console.warn("Couldn't save in this browser", err);

    return false;
  }
}

function setItem<T>(key: string, value: T): boolean {
  const saved = writeText(key, JSON.stringify(value));

  markSaved(key, saved);

  if (saved) {
    markReadable(key, true);
  }

  return saved;
}

function removeItem(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch (err) {
    console.warn("Couldn't remove from this browser", err);
  }
}

/** Saves several things at once. If one of them doesn't fit, everything goes back to how it was. */
export function saveTogether(save: () => boolean[]): boolean {
  const before = Object.values(KEYS).map((key) => ({ key, text: readText(key) }));

  if (save().every(Boolean)) {
    return true;
  }

  before.forEach(({ key, text }) => {
    if (text === null) {
      removeItem(key);
    } else {
      writeText(key, text);
    }
    markSaved(key, true);
  });

  return false;
}

// ── Categories ──

const DEFAULT_CATEGORIES = [
  "Code Review",
  "Development",
  "Meeting",
  "Project Management",
  "Technical Assistance",
];

// ── Data Management ──
export function clearAllData(): void {
  Object.values(KEYS).forEach((key) => {
    removeItem(key);
    removeItem(copyKey(key));
  });
}

export function clearRunningTimer(): void {
  removeItem(KEYS.runningTimer);
}

export function getCategories(): string[] {
  return getList<string>(KEYS.categories, DEFAULT_CATEGORIES);
}

export function getFeatureToggles(): FeatureToggles {
  return getItem<FeatureToggles>(KEYS.featureToggles, DEFAULT_TOGGLES, isObject);
}

export function getNotes(): Note[] {
  const raw = getItem<unknown>(KEYS.notes, null, isObject);

  if (raw === null) {
    return [];
  }

  const normalized = normalizeNotes(raw);

  // Save it back so an older shape is upgraded in place.
  setNotes(normalized);

  return normalized;
}

export function getPtoEntries(): PtoEntry[] {
  return getList<PtoEntry>(KEYS.ptoEntries, []);
}

export function getPtoHolidays(): Holiday[] {
  return getList<Holiday>(KEYS.ptoHolidays, []);
}

// ── PTO ──
export function getPtoSettings(): PtoSettings | null {
  return getItem<PtoSettings | null>(KEYS.ptoSettings, null, isObjectOrNull);
}

// ── Running Timer ──
export function getRunningTimer(): RunningTimer | null {
  return getItem<RunningTimer | null>(KEYS.runningTimer, null, isObjectOrNull);
}

// ── Tasks ──
export function getTasks(): Task[] {
  return getList<Task>(KEYS.tasks, []);
}

// ── Time Entries ──
export function getTimeEntries(): TimeEntry[] {
  return getList<TimeEntry>(KEYS.entries, []);
}

// ── Initialize ──
export function initializeStorage(): void {
  migrateOldData();

  if (!readText(KEYS.categories)) {
    setCategories(DEFAULT_CATEGORIES);
  }
}

// ── Notes ──

// A title that is just a short date label (e.g. "Jun 27") adds nothing, so it's
// dropped; any other title is folded into the body as a first line.
const DATE_LABEL_TITLE = /^[A-Z][a-z]{2} \d{1,2}$/;

type LegacyNote = Partial<Note> & { title?: string; color?: string };

function rid(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function migrateOldData(): void {
  // Migrate legacy keys (no wb_ prefix) to new format
  const legacyMap: Record<string, string> = {
    timeEntries: KEYS.entries,
    categories: KEYS.categories,
    runningTimer: KEYS.runningTimer,
  };

  Object.entries(legacyMap).forEach(([oldKey, newKey]) => {
    const oldData = readText(oldKey);

    if (oldData && !readText(newKey)) {
      writeText(newKey, oldData);
    }
  });
}

/**
 * Coerce any historical notes shape into the current `Note[]` model:
 * a current `Note[]`, an old v5 array with `title`/`color`, or a date-keyed
 * `Record<dateKey, string>`. Empty entries are dropped; sorted newest-first.
 */
export function normalizeNotes(raw: unknown): Note[] {
  let notes: Note[];

  if (Array.isArray(raw)) {
    notes = (raw as LegacyNote[])
      .filter(isObject)
      .map((n) => {
        const title = n.title?.trim() ?? "";
        const heading = title && !DATE_LABEL_TITLE.test(title) ? `${title}\n` : "";
        const created = n.createdAt ?? new Date().toISOString();

        return {
          id: n.id ?? rid(),
          body: `${heading}${n.body ?? ""}`.trim(),
          createdAt: created,
          updatedAt: n.updatedAt ?? created,
        };
      })
      .filter((n) => n.body);
  } else if (raw && typeof raw === "object") {
    notes = Object.entries(raw as NotesMap)
      .filter(([, body]) => typeof body === "string" && body.trim())
      .map(([dateKey, body]) => {
        const iso = new Date(dateKey + "T00:00:00").toISOString();

        return { id: rid(), body, createdAt: iso, updatedAt: iso };
      });
  } else {
    notes = [];
  }

  return notes.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function setCategories(categories: string[]): boolean {
  return setItem(KEYS.categories, categories);
}

export function setFeatureToggles(toggles: FeatureToggles): boolean {
  return setItem(KEYS.featureToggles, toggles);
}

export function setNotes(notes: Note[]): boolean {
  return setItem(KEYS.notes, notes);
}

export function setPtoEntries(entries: PtoEntry[]): boolean {
  return setItem(KEYS.ptoEntries, entries);
}

// ── Feature Toggles ──

const DEFAULT_TOGGLES: FeatureToggles = {
  timer: true,
  tasks: true,
  notes: true,
  pto: true,
};

export function setPtoHolidays(holidays: Holiday[]): boolean {
  return setItem(KEYS.ptoHolidays, holidays);
}

export function setPtoSettings(settings: PtoSettings): boolean {
  return setItem(KEYS.ptoSettings, settings);
}

export function setRunningTimer(timer: RunningTimer): boolean {
  return setItem(KEYS.runningTimer, timer);
}

export function setTasks(tasks: Task[]): boolean {
  return setItem(KEYS.tasks, tasks);
}

export function setTimeEntries(entries: TimeEntry[]): boolean {
  return setItem(KEYS.entries, entries);
}
