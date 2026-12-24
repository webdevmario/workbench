import {
  getCategories,
  getNotes,
  getPtoEntries,
  getTasks,
  getTimeEntries,
  normalizeNotes,
  saveTogether,
  setCategories,
  setNotes,
  setPtoEntries,
  setPtoHolidays,
  setPtoSettings,
  setTasks,
  setTimeEntries,
} from "@/services/storage";
import type { WorkbenchExport } from "@/types";

type Loose = Record<string, unknown>;

const isObject = (value: unknown): value is Loose => typeof value === "object" && value !== null;
const isDate = (value: unknown) => typeof value === "string" && !Number.isNaN(Date.parse(value));

const isEntry = (value: unknown) => isObject(value) && isDate(value.startTime) && isDate(value.endTime);
const isTask = (value: unknown) => isObject(value) && typeof value.title === "string";
const isDay = (value: unknown) => isObject(value) && isDate(value.date);

/** True when it's missing, or a list whose items all look right. */
function isListOf(value: unknown, isItem: (item: unknown) => boolean): boolean {
  return value === undefined || (Array.isArray(value) && value.every(isItem));
}

type ImportFile = Partial<Omit<WorkbenchExport, "pto" | "notes">> & {
  notes?: unknown;
  pto?: Partial<WorkbenchExport["pto"]>;
};

function readFile(text: string): ImportFile {
  let data: unknown;

  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("That file isn't a Workbench export. Nothing was imported.");
  }

  if (!isObject(data) || !(data.entries || data.tasks || data.notes || data.pto)) {
    throw new Error("That file has no Workbench data in it. Nothing was imported.");
  }

  const pto = isObject(data.pto) ? data.pto : {};
  const isGood =
    isListOf(data.entries, isEntry) &&
    isListOf(data.tasks, isTask) &&
    isListOf(data.categories, (category) => typeof category === "string") &&
    isListOf(pto.entries, isDay) &&
    isListOf(pto.holidays, isDay);

  if (!isGood) {
    throw new Error("Part of that file can't be read. Nothing was imported.");
  }

  // Checked above, as far as the app needs.
  return data as ImportFile;
}

function addNew<T extends { id: string }>(existing: T[], incoming: T[]): T[] {
  const ids = new Set(existing.map((item) => item.id));

  return [...existing, ...incoming.filter((item) => !ids.has(item.id))];
}

/** Adds an exported file's data to what's here. All of it, or an error to show and nothing at all. */
export function importData(text: string): void {
  const { categories, entries, notes, pto, tasks } = readFile(text);

  const saved = saveTogether(() => [
    !entries || setTimeEntries(addNew(getTimeEntries(), entries)),
    !tasks || setTasks(addNew(getTasks(), tasks)),
    !categories || setCategories([...new Set([...getCategories(), ...categories])]),
    // normalizeNotes handles every historical shape (date-keyed object, old v5 Note[], current Note[]).
    !notes || setNotes(addNew(getNotes(), normalizeNotes(notes))),
    !pto?.entries || setPtoEntries(addNew(getPtoEntries(), pto.entries)),
    !pto?.settings || setPtoSettings(pto.settings),
    !pto?.holidays?.length || setPtoHolidays(pto.holidays),
  ]);

  if (!saved) {
    throw new Error("This browser has no room to save that file. Nothing was imported.");
  }
}
