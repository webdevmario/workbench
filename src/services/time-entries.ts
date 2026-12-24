import { getDateKey, parseDateKey } from "@/services/dates";
import type { TimeEntry } from "@/types";

/** What the add and edit forms hold: a `YYYY-MM-DD` date and `HH:MM` or `HH:MM:SS` times. */
export interface EntryForm {
  category: string;
  date: string;
  startTime: string;
  endTime: string;
}

const DAY_MS = 24 * 60 * 60 * 1000;

function daysBetween(from: Date, to: Date): number {
  const start = parseDateKey(getDateKey(from));
  const end = parseDateKey(getDateKey(to));

  // Rounded, because a day is 23 or 25 hours long when the clocks change.
  return Math.round((end.getTime() - start.getTime()) / DAY_MS);
}

/** The form's start and end, or the message to show when they can't be read. */
function readTimes(form: EntryForm, days: number): { start: Date; end: Date } | string {
  const start = new Date(`${form.date}T${form.startTime}`);
  const end = new Date(`${form.date}T${form.endTime}`);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return "Please fill in date and times";
  }

  end.setDate(end.getDate() + days);

  return { start, end };
}

/** A new entry from the form, or the message to show when it can't be added. */
export function newEntry(form: EntryForm): TimeEntry | string {
  const times = readTimes(form, 0);

  if (typeof times === "string") {
    return times;
  }

  if (times.end <= times.start) {
    return "End time must be after start time";
  }

  return {
    id: Date.now().toString(),
    category: form.category,
    startTime: times.start.toISOString(),
    endTime: times.end.toISOString(),
  };
}

/** The changes to save for an edited entry, or the message to show. One that ran past midnight still does. */
export function moveEntry(entry: TimeEntry, form: EntryForm): Partial<TimeEntry> | string {
  const times = readTimes(form, daysBetween(new Date(entry.startTime), new Date(entry.endTime)));

  if (typeof times === "string") {
    return times;
  }

  if (times.end < times.start) {
    return "End time must be after start time";
  }

  return {
    category: form.category,
    startTime: times.start.toISOString(),
    endTime: times.end.toISOString(),
  };
}
