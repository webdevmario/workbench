import { describe, expect, it } from "vitest";

import { moveEntry, newEntry } from "@/services/time-entries";
import type { TimeEntry } from "@/types";

const form = { category: "Meeting", date: "2026-03-15", startTime: "09:00", endTime: "10:30" };
const at = (text: string) => new Date(text).toISOString();
const entry = (start: string, end: string): TimeEntry => ({
  id: "1",
  category: "Development",
  startTime: at(start),
  endTime: at(end),
});

describe("newEntry", () => {
  it("reads the form in local time", () => {
    expect(newEntry(form)).toMatchObject({
      category: "Meeting",
      startTime: at("2026-03-15T09:00"),
      endTime: at("2026-03-15T10:30"),
    });
  });

  it("asks for a missing date or time", () => {
    expect(newEntry({ ...form, date: "" })).toBe("Please fill in date and times");
    expect(newEntry({ ...form, endTime: "" })).toBe("Please fill in date and times");
  });

  it("refuses an end at or before the start", () => {
    expect(newEntry({ ...form, endTime: "09:00" })).toBe("End time must be after start time");
    expect(newEntry({ ...form, endTime: "08:00" })).toBe("End time must be after start time");
  });
});

describe("moveEntry", () => {
  it("moves an entry to the form's day and times", () => {
    const moved = moveEntry(entry("2026-03-01T13:00:05", "2026-03-01T14:00:10"), {
      ...form,
      startTime: "13:00:05",
      endTime: "14:00:10",
    });

    expect(moved).toEqual({
      category: "Meeting",
      startTime: at("2026-03-15T13:00:05"),
      endTime: at("2026-03-15T14:00:10"),
    });
  });

  it("keeps an entry that ran past midnight ending the next day", () => {
    const moved = moveEntry(entry("2026-03-07T23:00", "2026-03-08T01:00"), {
      category: "Meeting",
      date: "2026-03-07",
      startTime: "23:00:00",
      endTime: "01:00:00",
    });

    expect(moved).toMatchObject({ startTime: at("2026-03-07T23:00"), endTime: at("2026-03-08T01:00") });
  });

  it("says so instead of saving times that don't work", () => {
    const old = entry("2026-03-01T13:00", "2026-03-01T14:00");

    expect(moveEntry(old, { ...form, date: "" })).toBe("Please fill in date and times");
    expect(moveEntry(old, { ...form, endTime: "08:00" })).toBe("End time must be after start time");
  });
});
