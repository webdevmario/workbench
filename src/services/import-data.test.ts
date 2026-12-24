import { afterEach, describe, expect, it, vi } from "vitest";

import { importData } from "@/services/import-data";
import { getNotes, getPtoHolidays, getTasks, getTimeEntries, setTimeEntries } from "@/services/storage";

const entry = (id: string) => ({
  id,
  category: "Meeting",
  startTime: "2026-03-15T14:00:00.000Z",
  endTime: "2026-03-15T15:00:00.000Z",
});
const task = { id: "t1", title: "Water the plants", done: false };

afterEach(() => vi.restoreAllMocks());

describe("importData", () => {
  it("adds what's new and keeps what's here", () => {
    setTimeEntries([{ ...entry("1"), category: "Mine" }]);
    importData(
      JSON.stringify({
        entries: [entry("1"), entry("2")],
        tasks: [task],
        notes: { "2026-01-02": "An old daily note" },
        pto: { holidays: [{ date: "2026-07-03", name: "Day off", note: "" }] },
      }),
    );

    expect(getTimeEntries().map((e) => [e.id, e.category])).toEqual([
      ["1", "Mine"],
      ["2", "Meeting"],
    ]);
    expect(getTasks()).toEqual([task]);
    expect(getNotes()[0]?.body).toBe("An old daily note");
    expect(getPtoHolidays()).toHaveLength(1);
  });

  it.each([
    ["not JSON", "hello", "isn't a Workbench export"],
    ["some other file", '{"name":"x"}', "has no Workbench data"],
    [
      "a bad date",
      JSON.stringify({ tasks: [task], entries: [{ ...entry("2"), endTime: "soon" }] }),
      "can't be read",
    ],
    ["a list that isn't one", JSON.stringify({ tasks: [task], pto: { entries: "x" } }), "can't be read"],
  ])("refuses %s and changes nothing", (_name, text, message) => {
    setTimeEntries([entry("1")]);

    expect(() => importData(text)).toThrow(message);
    expect(getTimeEntries()).toEqual([entry("1")]);
    expect(getTasks()).toEqual([]);
  });

  it("puts everything back when the browser runs out of room partway", () => {
    setTimeEntries([entry("1")]);
    const save = localStorage.setItem.bind(localStorage);

    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(localStorage, "setItem").mockImplementation((key, text) => {
      if (key === "wb_tasks") {
        throw new Error("Full");
      }
      save(key, text);
    });

    expect(() => importData(JSON.stringify({ entries: [entry("2")], tasks: [task] }))).toThrow("no room");
    expect(getTimeEntries()).toEqual([entry("1")]);
    expect(getTasks()).toEqual([]);
  });
});
